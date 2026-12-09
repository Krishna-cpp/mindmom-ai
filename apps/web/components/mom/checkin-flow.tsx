"use client";

import type { ConsentScopes, ProsodyFeatures, WearableFeatures } from "@mindmom/shared";
import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { AudioLines, Lock, MessageCircleHeart, Mic, PenLine, ShieldCheck, Square, Trash2, Watch } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { startVoiceCheckIn, type VoiceSession } from "@/lib/audio/recorder";
import { sendOrQueue } from "@/lib/offline/queue";
import { assessTextSync } from "@/lib/safety";
import { Orb } from "@/components/orb/orb";
import { Button } from "@/components/ui/button";
import { DisplayTitle, GlassPanel, MonoLabel } from "@/components/cinematic/glass";
import { Textarea } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { FlowHeader } from "./flow-header";
import { DawnBackdrop } from "./dawn-backdrop";
import { useMom } from "./mom-context";
import { RatingScale } from "./rating-scale";
import { KEYS, read, write, type LastUpload, type PendingWearable } from "./store";

const MAX_SEC = 90;
const VOICE_PROMPTS = ["v1", "v2", "v3", "v4", "v5"] as const;

type Mode = "voice" | "text";
type Stage = "capture" | "kept" | "rate" | "saving" | "done";
type VoiceState = "idle" | "consent" | "starting" | "recording" | "processing" | "error";

export function countNumbers(p: ProsodyFeatures): number {
  let n = 0;
  for (const [k, v] of Object.entries(p)) {
    if (k === "extractorVersion") continue;
    if (Array.isArray(v)) n += v.length;
    else if (typeof v === "number") n++;
  }
  return n;
}

export function CheckinFlow() {
  const t = useTranslations("checkin");
  const actions = useTranslations("common.actions");
  const router = useRouter();
  const reduce = useReducedMotion();
  const { mother, motherId, refresh } = useMom();

  const [mode, setMode] = React.useState<Mode>("voice");
  const [stage, setStage] = React.useState<Stage>("capture");
  const [voice, setVoice] = React.useState<VoiceState>("idle");
  const [elapsed, setElapsed] = React.useState(0);
  const [prosody, setProsody] = React.useState<ProsodyFeatures | null>(null);
  const [text, setText] = React.useState("");
  const [ratings, setRatings] = React.useState<{ mood?: number; sleep?: number; energy?: number }>({});
  const [queued, setQueued] = React.useState(false);
  const [promptIdx, setPromptIdx] = React.useState(0);
  const [wearable, setWearable] = React.useState<PendingWearable | null>(null);

  const levelRef = React.useRef(0);
  const sessionRef = React.useRef<VoiceSession | null>(null);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    const lit = read<string | null>(KEYS.literacy, null);
    setMode(lit === "high" ? "text" : "voice");
    setPromptIdx(Math.floor(Date.now() / 86_400_000) % VOICE_PROMPTS.length);
    setWearable(read<PendingWearable | null>(KEYS.wearable, null));
  }, []);

  // rotate the gentle prompt while idle/recording
  React.useEffect(() => {
    if (stage !== "capture" || mode !== "voice") return;
    const id = window.setInterval(() => setPromptIdx((i) => (i + 1) % VOICE_PROMPTS.length), 12000);
    return () => window.clearInterval(id);
  }, [stage, mode]);

  // always release the mic on unmount
  React.useEffect(
    () => () => {
      sessionRef.current?.cancel();
      if (timerRef.current) window.clearInterval(timerRef.current);
    },
    [],
  );

  const consent = mother?.consent;

  async function enableVoiceConsent() {
    if (!consent || !motherId) return;
    const { version: _v, ...scopes } = consent;
    void _v;
    const next: ConsentScopes = { ...scopes, voiceFeatures: true };
    await fetch(`/api/mothers/${motherId}/consent`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(next) }).catch(() => null);
    await refresh();
    void beginRecording(true);
  }

  async function beginRecording(skipConsent = false) {
    if (!skipConsent && consent && !consent.voiceFeatures) {
      setVoice("consent");
      return;
    }
    setVoice("starting");
    try {
      const s = await startVoiceCheckIn((lvl) => {
        levelRef.current = lvl;
      });
      sessionRef.current = s;
      setElapsed(0);
      setVoice("recording");
      const started = Date.now();
      timerRef.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - started) / 1000);
        setElapsed(sec);
        if (sec >= MAX_SEC) void stopRecording();
      }, 250);
    } catch {
      setVoice("error");
    }
  }

  async function stopRecording() {
    const s = sessionRef.current;
    if (!s) return;
    sessionRef.current = null;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setVoice("processing");
    levelRef.current = 0;
    try {
      const features = await s.stop(); // features extracted on this device; PCM zeroed
      setProsody(features);
      setStage("kept");
      setVoice("idle");
    } catch {
      setVoice("error");
    }
  }

  function cancelRecording() {
    sessionRef.current?.cancel();
    sessionRef.current = null;
    if (timerRef.current) window.clearInterval(timerRef.current);
    levelRef.current = 0;
    setVoice("idle");
    setElapsed(0);
  }

  function buildBody(extra?: Partial<{ mood: number; sleep: number; energy: number }>) {
    const attachWearable = wearable && consent?.wearable ? wearable.features : undefined;
    const r = { ...ratings, ...extra };
    return {
      motherId: motherId!,
      at: new Date().toISOString(),
      mode,
      ...(r.mood ? { mood: r.mood } : {}),
      ...(r.sleep ? { sleep: r.sleep } : {}),
      ...(r.energy ? { energy: r.energy } : {}),
      ...(mode === "text" && text.trim() ? { text: text.trim() } : {}),
      ...(mode === "voice" && prosody ? { prosody } : {}),
      ...(attachWearable ? { wearable: attachWearable } : {}),
      source: "device" as const,
    };
  }

  function remember(body: ReturnType<typeof buildBody>, wasQueued: boolean, received?: { prosody: ProsodyFeatures | null; wearable: WearableFeatures | null; textStored: boolean }) {
    const last: LastUpload = {
      at: body.at,
      mode: body.mode,
      queued: wasQueued,
      prosody: received ? received.prosody : (body.prosody ?? null),
      wearable: received ? received.wearable : (body.wearable ?? null),
      textSent: !!body.text,
      textStored: received ? received.textStored : null,
      ratings: { mood: body.mood, sleep: body.sleep, energy: body.energy },
    };
    write(KEYS.lastUpload, last);
    write(KEYS.lastCheckin, body.at);
    if (body.wearable) {
      write(KEYS.wearable, null);
      setWearable(null);
    }
  }

  /** Text: safety check ON DEVICE first. Crisis → go to /crisis immediately and still send. */
  function continueFromText() {
    if (text.trim() && assessTextSync(text).crisis) {
      const body = buildBody();
      void sendOrQueue("/api/checkins", body, "Check-in").then((r) => remember(body, r.queued));
      router.push(`/crisis?m=${encodeURIComponent(motherId ?? "")}`);
      return;
    }
    setStage("rate");
  }

  async function submit() {
    if (!motherId) return;
    setStage("saving");
    const body = buildBody();
    const r = await sendOrQueue("/api/checkins", body, "Check-in");
    const resp = r.response as { crisis?: boolean; received?: { prosody: ProsodyFeatures | null; wearable: WearableFeatures | null; textStored: boolean } } | undefined;
    remember(body, r.queued, resp?.received);
    if (resp?.crisis) {
      router.push(`/crisis?m=${encodeURIComponent(motherId)}`);
      return;
    }
    setQueued(r.queued);
    setStage("done");
    void refresh();
  }

  const allRated = !!(ratings.mood && ratings.sleep && ratings.energy);
  const mm = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  const fullscreenVoice = stage === "capture" && mode === "voice" && (voice === "recording" || voice === "processing" || voice === "starting");
  const step = stage === "capture" || stage === "kept" ? 1 : stage === "rate" ? 2 : 3;

  const fade = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    exit: reduce ? { opacity: 0 } : { opacity: 0, y: -12 },
    transition: { duration: reduce ? 0.1 : 0.4, ease: [0.16, 1, 0.3, 1] as const },
  };

  return (
    <div className="px-4 py-5 sm:px-0">
      <DawnBackdrop />
      <GlassPanel className="relative !p-4 sm:!p-6">
      <FlowHeader
        center={<MonoLabel className="text-ink-muted">{t("stepProgress", { step })}</MonoLabel>}
        onBack={stage === "rate" ? () => setStage(mode === "voice" && prosody ? "kept" : "capture") : stage === "kept" ? () => setStage("capture") : undefined}
      />

      <AnimatePresence mode="wait" initial={false}>
        {stage === "capture" && (
          <motion.main key={`capture-${mode}`} {...fade} className="flex flex-col">
            {!fullscreenVoice && (
              <SegmentedControl
                block
                aria-label={t("modeLabel")}
                className="mt-2"
                value={mode}
                onValueChange={(v) => {
                  cancelRecording();
                  setMode(v);
                }}
                options={[
                  { value: "voice", label: t("modeVoice"), icon: <Mic className="size-4" /> },
                  { value: "text", label: t("modeText"), icon: <PenLine className="size-4" /> },
                ]}
              />
            )}

            {mode === "voice" ? (
              <div className="flex flex-1 flex-col items-center text-center">
                <DisplayTitle size="md" className="mt-6 px-2 normal-case !leading-tight" lead={voice === "processing" ? t("processing") : t(`voicePrompts.${VOICE_PROMPTS[promptIdx]}`)} />
                <p className="mt-3 min-h-6 text-callout text-ink-muted" aria-live="polite">
                  {voice === "recording" ? t("listening") : voice === "error" ? "" : t("voiceHint")}
                </p>

                {fullscreenVoice && (
                  <div className="mm-enter mt-12 flex flex-col items-center gap-6">
                    <div className="size-[min(52vw,200px)]">
                      <Orb getAmplitude={() => levelRef.current} label={voice === "recording" ? t("listening") : undefined} />
                    </div>
                    {voice === "recording" && (
                      <p className="tabular text-callout text-ink" aria-live="off">
                        {mm}
                        <span className="text-ink-subtle"> / 1:30</span>
                      </p>
                    )}
                  </div>
                )}

                {voice === "consent" && (
                  <div className="mt-8 w-full rounded-xl bg-surface-raised p-5 text-left ring-1 ring-border">
                    <p className="flex items-center gap-2 text-headline font-semibold text-ink">
                      <AudioLines className="size-5 text-ink-muted" /> {t("voiceConsentTitle")}
                    </p>
                    <p className="mt-2 text-subhead text-ink-muted">{t("voiceConsentBody")}</p>
                    <div className="mt-4 flex flex-col gap-2">
                      <Button block size="lg" onClick={enableVoiceConsent}>
                        {t("voiceConsentYes")}
                      </Button>
                      <Button block size="lg" variant="ghost" onClick={() => setMode("text")}>
                        {t("typeInstead")}
                      </Button>
                    </div>
                  </div>
                )}

                {voice === "error" && (
                  <div className="mt-8 w-full rounded-xl p-5 text-left text-ink ring-1 ring-border">
                    <p className="text-headline font-semibold">{t("micErrorTitle")}</p>
                    <p className="mt-1 text-subhead text-ink-muted">{t("micError")}</p>
                    <div className="mt-4 flex gap-2">
                      <Button size="md" variant="inverse" onClick={() => setMode("text")}>
                        {t("typeInstead")}
                      </Button>
                      <Button size="md" variant="ghost" onClick={() => void beginRecording()}>
                        {t("tryAgain")}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="mt-auto w-full pt-6">
                  {voice === "recording" ? (
                    <div className="flex flex-col items-center gap-3">
                      <Button size="xl" block variant="inverse" leadingIcon={<Square className="fill-current" />} onClick={() => void stopRecording()} data-testid="voice-stop">
                        {t("stop")}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={cancelRecording}>
                        {t("cancel")}
                      </Button>
                    </div>
                  ) : voice === "idle" || voice === "starting" ? (
                    <Button size="xl" block leadingIcon={<Mic />} loading={voice === "starting"} onClick={() => void beginRecording()} data-testid="voice-start">
                      {t("tapToTalk")}
                    </Button>
                  ) : null}
                  {(voice === "idle" || voice === "recording") && (
                    <p className="mx-auto mt-4 flex max-w-xs items-start justify-center gap-1.5 text-footnote text-ink-muted">
                      <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                      {t("privacyNote")}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col">
                <DisplayTitle size="md" className="mt-6 normal-case !leading-tight" lead={t(`voicePrompts.${VOICE_PROMPTS[promptIdx]}`)} />
                <p className="mt-3 text-callout text-ink-muted">{t("journalHint")}</p>
                <label htmlFor="journal" className="sr-only">
                  {t("journalLabel")}
                </label>
                <Textarea
                  id="journal"
                  data-testid="journal"
                  value={text}
                  maxLength={4000}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t("journalPlaceholder")}
                  className="mt-5 min-h-48 bg-surface-raised text-body"
                />
                {consent && !consent.textJournal && (
                  <p className="mt-2 flex items-start gap-1.5 text-footnote text-ink-muted">
                    <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" /> {t("journalNotStored")}
                  </p>
                )}
                <Link href="/mom/chat" className="mt-4 inline-flex min-h-11 items-center gap-2 self-start rounded-pill px-1 text-subhead font-medium text-accent">
                  <MessageCircleHeart aria-hidden className="size-4" /> {t("chatInstead")}
                </Link>
                <div className="mt-auto pt-6">
                  <Button size="xl" block onClick={continueFromText} data-testid="text-continue">
                    {text.trim() ? actions("next") : t("skipWriting")}
                  </Button>
                </div>
              </div>
            )}
          </motion.main>
        )}

        {stage === "kept" && prosody && (
          <motion.main key="kept" {...fade} className="flex flex-col">
            <DisplayTitle size="md" className="mt-6 text-center normal-case !leading-tight" lead={t("keptTitle")} />
            <p className="mx-auto mt-3 max-w-sm text-center text-callout text-ink-muted">{t("keptBody", { count: countNumbers(prosody) })}</p>
            <ul className="mt-8 flex flex-col divide-y divide-border border-y border-border">
              <KeptRow icon={<Trash2 />} tone="sage" title={t("keptAudio")} value={t("keptAudioValue")} />
              <KeptRow icon={<ShieldCheck />} tone="sage" title={t("keptWords")} value={t("keptWordsValue")} />
              <KeptRow
                icon={<AudioLines />}
                tone="accent"
                title={t("keptNumbers", { count: countNumbers(prosody) })}
                value={t("keptLength", { sec: Math.round(prosody.durationSec) })}
              />
              {wearable && consent?.wearable && <KeptRow icon={<Watch />} tone="lilac" title={t("keptWearable")} value={wearable.date} />}
            </ul>
            <Link href="/mom/privacy#left" className="mt-3 inline-flex min-h-11 items-center self-center px-2 text-subhead font-medium text-accent">
              {t("keptSeeExact")}
            </Link>
            <div className="mt-auto pt-6">
              <Button size="xl" block onClick={() => setStage("rate")} data-testid="kept-continue">
                {actions("next")}
              </Button>
            </div>
          </motion.main>
        )}

        {stage === "rate" && (
          <motion.main key="rate" {...fade} className="flex flex-col">
            <DisplayTitle size="md" className="mt-6 normal-case !leading-tight" lead={t("rateTitle")} />
            <div className="mt-8 flex flex-col gap-8">
              <RatingScale
                name="mood"
                tone="accent"
                label={t("mood.label")}
                words={[t("mood.veryLow"), t("mood.low"), t("mood.okay"), t("mood.good"), t("mood.great")]}
                value={ratings.mood}
                onChange={(v) => setRatings((r) => ({ ...r, mood: v }))}
              />
              <RatingScale
                name="sleep"
                tone="lilac"
                label={t("sleep.label")}
                words={[t("sleep.s1"), t("sleep.s2"), t("sleep.s3"), t("sleep.s4"), t("sleep.s5")]}
                value={ratings.sleep}
                onChange={(v) => setRatings((r) => ({ ...r, sleep: v }))}
              />
              <RatingScale
                name="energy"
                tone="sage"
                label={t("energy.label")}
                words={[t("energy.e1"), t("energy.e2"), t("energy.e3"), t("energy.e4"), t("energy.e5")]}
                value={ratings.energy}
                onChange={(v) => setRatings((r) => ({ ...r, energy: v }))}
              />
            </div>
            <div className="mt-auto pt-6">
              <Button size="xl" block disabled={!allRated} onClick={() => void submit()} data-testid="checkin-submit">
                {t("submit")}
              </Button>
            </div>
          </motion.main>
        )}

        {(stage === "saving" || stage === "done") && (
          <motion.main key="done" {...fade} className="flex flex-col items-center text-center">
            <div data-testid={stage === "done" ? "checkin-done" : undefined}>
              <DisplayTitle size="md" className="mt-6 normal-case !leading-tight" lead={stage === "saving" ? t("saving") : queued ? t("doneTitle") : t("savedTitle")} />
            </div>
            {stage === "done" && (
              <>
                <p className="mt-3 max-w-xs text-callout text-ink-muted">{t(supportiveKey(ratings))}</p>
                {queued && <p className="mt-4 text-callout text-ink-muted">{t("doneQueued")}</p>}
                <div className="mt-auto flex w-full flex-col gap-2 pt-8">
                  <Button asChild size="xl" block>
                    <Link href="/mom">{t("backHome")}</Link>
                  </Button>
                  <Button asChild size="lg" variant="ghost" block>
                    <Link href="/mom/insights">{t("seeWeeks")}</Link>
                  </Button>
                </div>
              </>
            )}
          </motion.main>
        )}
      </AnimatePresence>
      </GlassPanel>
    </div>
  );
}

/** A warm line chosen from her own taps — never a judgement, never a number. */
function supportiveKey(r: { mood?: number; sleep?: number; energy?: number }) {
  if ((r.mood ?? 3) <= 2) return "doneHeavy";
  if ((r.sleep ?? 3) <= 2) return "doneTired";
  if ((r.mood ?? 3) >= 4) return "doneLight";
  return "doneBody";
}

function KeptRow({ icon, title, value }: { icon: React.ReactNode; tone?: "sage" | "accent" | "lilac"; title: string; value: string }) {
  return (
    <li className="flex min-h-14 items-center gap-3 py-3">
      <span className="text-ink-muted [&_svg]:size-5">{icon}</span>
      <span className="flex-1 text-callout text-ink">{title}</span>
      <span className="text-callout text-ink-muted">{value}</span>
    </li>
  );
}
