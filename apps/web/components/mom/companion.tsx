"use client";

import { Mic, Type } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { DisplayTitle, GlassCard, MonoLabel } from "@/components/cinematic/glass";
import { Scene } from "@/components/cinematic/scene/scene";
import type { OrbState } from "@/components/cinematic/scene/gl";
import { OrbStill } from "@/components/cinematic/world";
import { Button } from "@/components/ui/button";
import { startVoiceCheckIn, type VoiceSession } from "@/lib/audio/recorder";
import { assessTextSync } from "@/lib/safety";
import { submitCheckIn } from "@/lib/services/checkins";
import { sendMessage, type Turn } from "@/lib/services/companion";
import { useMom } from "./mom-context";
import { KEYS, write, type LastUpload } from "./store";

const LANGUAGES = ["en", "hi", "kn"] as const;
type Language = (typeof LANGUAGES)[number];
const BAR_COUNT = 21;

export function Companion({ motherId }: { motherId: string }) {
  const t = useTranslations("companion");
  const locale = useLocale();
  const router = useRouter();
  const { mother, refresh } = useMom();
  const voiceAllowed = mother?.consent.voiceFeatures === true;
  const [language, setLanguage] = useState<Language>(locale === "hi" || locale === "kn" ? locale : "en");
  const [mode, setMode] = useState<"mic" | "text">("mic");
  const [state, setState] = useState<OrbState>("idle");
  const [opening, setOpening] = useState(false);
  const [history, setHistory] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const session = useRef<VoiceSession | null>(null);
  const generation = useRef(0);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const amplitude = useRef(0);
  const waveform = useRef<HTMLDivElement>(null);
  const levels = useRef<number[]>(Array(BAR_COUNT).fill(0));
  const lastSample = useRef(0);
  const getAmplitude = useCallback(() => amplitude.current, []);
  const recording = state === "listening" || state === "muted";
  const busy = opening || state === "thinking";
  const crisisHref = `/crisis?from=button&m=${encodeURIComponent(motherId)}`;

  const showLevel = useCallback((level: number) => {
    amplitude.current = level;
    const now = performance.now();
    if (now - lastSample.current < 50) return;
    lastSample.current = now;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("mm-reduced-motion")) return;
    levels.current.push(level);
    levels.current.shift();
    waveform.current?.querySelectorAll<HTMLElement>("span").forEach((bar, index) => {
      bar.style.transform = `scaleY(${0.12 + 0.88 * (levels.current[index] ?? 0)})`;
    });
  }, []);

  function resetLevel() {
    amplitude.current = 0;
    levels.current.fill(0);
    waveform.current?.querySelectorAll<HTMLElement>("span").forEach((bar) => {
      bar.style.transform = "scaleY(0.12)";
    });
  }

  useEffect(() => {
    const operation = generation.current;
    return () => {
      generation.current = operation + 1;
      session.current?.cancel();
      session.current = null;
      if (replyTimer.current !== null) clearTimeout(replyTimer.current);
      if (recordingTimer.current !== null) clearTimeout(recordingTimer.current);
    };
  }, []);

  function resetReply() {
    if (replyTimer.current !== null) clearTimeout(replyTimer.current);
    replyTimer.current = null;
  }

  async function start() {
    if (!voiceAllowed) return;
    const operation = generation.current;
    setOpening(true);
    setNotice("");
    try {
      const voice = await startVoiceCheckIn((level) => {
        if (operation === generation.current) showLevel(level);
      });
      if (operation !== generation.current) {
        voice.cancel();
        return;
      }
      session.current = voice;
      setState("listening");
      recordingTimer.current = setTimeout(() => void stop(), 90_000);
    } catch {
      if (operation === generation.current) setNotice(t("micError"));
    } finally {
      if (operation === generation.current) setOpening(false);
    }
  }

  async function stop() {
    resetReply();
    if (recordingTimer.current !== null) clearTimeout(recordingTimer.current);
    recordingTimer.current = null;
    const voice = session.current;
    session.current = null;
    resetLevel();
    if (!voice) {
      setState("ended");
      return;
    }
    const operation = generation.current;
    setState("thinking");
    setNotice("");
    try {
      const prosody = await voice.stop();
      if (operation !== generation.current) return;
      const result = await submitCheckIn({ motherId, mode: "voice", prosody });
      if (operation !== generation.current) return;
      if (!result.queued && !(result.response && typeof result.response === "object" && "checkInId" in result.response)) {
        throw new Error("Check-in rejected");
      }
      const at = new Date().toISOString();
      const lastUpload: LastUpload = {
        at, mode: "voice", queued: result.queued, prosody, wearable: null,
        textSent: false, textStored: result.queued ? null : false, ratings: {},
      };
      write(KEYS.lastUpload, lastUpload);
      write(KEYS.lastCheckin, at);
      setNotice(t(result.queued ? "voiceQueued" : "voiceSaved"));
      void refresh();
    } catch {
      if (operation === generation.current) setNotice(t("voiceError"));
    } finally {
      if (operation === generation.current) setState("ended");
    }
  }

  async function send() {
    const content = draft.trim();
    if (!content || busy) return;
    if (assessTextSync(content).crisis) {
      router.push(crisisHref);
      return;
    }
    resetReply();
    const operation = generation.current;
    const next: Turn[] = [...history, { role: "user", content }];
    setNotice("");
    setState("thinking");
    try {
      const result = await sendMessage(motherId, language, next.slice(-20));
      if (operation !== generation.current) return;
      if (result.crisis) {
        router.push(crisisHref);
        return;
      }
      setDraft("");
      if (!result.reply) {
        setHistory(next);
        setState("idle");
        return;
      }
      setHistory([...next, { role: "assistant", content: result.reply }]);
      setState("speaking");
      replyTimer.current = setTimeout(() => setState("idle"), 2000);
    } catch {
      if (operation === generation.current) {
        setNotice(t("chatError"));
        setState("idle");
      }
    }
  }

  function switchMode(next: "mic" | "text") {
    if (next === mode) return;
    resetReply();
    setNotice("");
    setMode(next);
    setState("idle");
  }

  return (
    <div className="px-4 py-5 sm:px-0 lg:grid lg:grid-cols-[1.55fr_1fr] lg:items-start lg:gap-8 lg:px-6">
      {/* full-bleed dark stage behind the whole page (covers the sky backdrop) */}
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_38%_45%,#1a0f33_0%,#0b0616_55%,#050309_100%)]" />
      <section aria-label={t("title")} className="relative text-white lg:sticky lg:top-24">
        <div className="flex items-center justify-between gap-3">
          <DisplayTitle lead={t("title")} size="lg" className="text-white" />
          <select
            aria-label={t("language")}
            value={language}
            onChange={(event) => setLanguage(event.target.value as Language)}
            className="min-h-11 min-w-16 rounded-xl border border-white/25 bg-white/10 px-2 text-sm text-white [&>option]:text-ink"
          >
            {LANGUAGES.map((lang) => <option key={lang} value={lang}>{lang.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="relative -mt-6 lg:-mt-10">
          {/* warm rim halo behind the orb (pure CSS, sits under the particles) */}
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 aspect-square h-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,transparent_50%,#ff7a5970_60%,#c04ae855_67%,transparent_78%)]" />
          <Scene mode="orb" orbState={state} getAmplitude={getAmplitude} still={<OrbStill state={state} className="mx-auto block h-full max-w-full" />} className="h-[clamp(340px,80vh,900px)]" />
          <div className="absolute inset-x-0 bottom-3 flex justify-center">
            <MonoLabel role="status" className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-white">{t(`states.${state}`)}</MonoLabel>
          </div>
        </div>
      </section>

      <div className="relative mt-4 space-y-3 lg:mt-16">
      <GlassCard as="section" aria-label={t("mode")} className="!p-4 sm:!p-6">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("mode")}>
          <Button variant={mode === "mic" ? "primary" : "outline"} aria-pressed={mode === "mic"} disabled={busy || recording} onClick={() => switchMode("mic")}><Mic aria-hidden className="size-4" /> {t("mic")}</Button>
          <Button variant={mode === "text" ? "primary" : "outline"} aria-pressed={mode === "text"} disabled={busy || recording} onClick={() => switchMode("text")}><Type aria-hidden className="size-4" /> {t("text")}</Button>
        </div>

        {mode === "mic" ? (
          <>
            <div ref={waveform} aria-hidden className="my-2 flex h-8 items-center justify-center gap-1">
              {Array.from({ length: BAR_COUNT }, (_, index) => (
                <span key={index} className="h-full w-1 rounded-full bg-accent" style={{ transform: "scaleY(0.12)" }} />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {recording ? (
                <Button variant="outline" className="flex-1" onClick={() => {
                  session.current?.setMuted(state !== "muted");
                  resetLevel();
                  setState(state === "muted" ? "listening" : "muted");
                }}>{t(state === "muted" ? "unmute" : "mute")}</Button>
              ) : (
                <Button className="flex-1" disabled={busy || !voiceAllowed} onClick={() => void start()}>{t(opening ? "opening" : "start")}</Button>
              )}
              <Button variant="outline" disabled={!recording} onClick={() => void stop()}>{t("stop")}</Button>
            </div>
            <p className="mt-3 text-sm text-ink-muted">{t("voicePrivacy")}</p>
            {!voiceAllowed && <Link className="inline-flex min-h-11 items-center text-sm text-accent underline" href="/mom/privacy">{t("voiceConsent")}</Link>}
          </>
        ) : (
          <form className="mt-4 space-y-2" onSubmit={(event) => { event.preventDefault(); void send(); }}>
            <label htmlFor="companion-message" className="sr-only">{t("message")}</label>
            <textarea
              id="companion-message"
              rows={2}
              maxLength={2000}
              placeholder={t("message")}
              value={draft}
              readOnly={busy}
              onChange={(event) => setDraft(event.target.value)}
              className="block min-h-11 w-full rounded-xl border border-border bg-surface-raised px-3 py-2 text-ink"
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" className="flex-1" disabled={busy || !draft.trim()}>{t("send")}</Button>
              <Button variant="outline" disabled={busy || state === "ended"} onClick={() => void stop()}>{t("stop")}</Button>
            </div>
          </form>
        )}
        {notice && <p role="status" className="mt-3 text-sm text-ink-muted">{notice}</p>}
      </GlassCard>

      <GlassCard as="section" className="!p-4 sm:!p-6" aria-labelledby="companion-history">
        <div className="flex items-center justify-between gap-2">
          <h2 id="companion-history" className="font-display text-2xl">{t("history")}</h2>
          <Button variant="ghost" disabled={busy || history.length === 0} onClick={() => {
            resetReply();
            if (state === "speaking") setState("idle");
            setHistory([]);
          }}>{t("clear")}</Button>
        </div>
        <p className="text-sm text-ink-muted">{t("simulated")}</p>
        <ol role="log" aria-labelledby="companion-history" className="space-y-2">
          {history.map((turn, index) => (
            <li key={index} className="mt-2 rounded-xl bg-surface-raised px-3 py-2">
              <MonoLabel>{t(turn.role === "user" ? "you" : "title")}</MonoLabel>
              <p className="whitespace-pre-wrap break-words text-sm">{turn.content}</p>
            </li>
          ))}
        </ol>
      </GlassCard>
      </div>
    </div>
  );
}
