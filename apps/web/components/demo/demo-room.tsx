"use client";

import { AnimatePresence, motion } from "@/components/motion/lite";
import { BarChart3, ChevronLeft, ChevronRight, Database, Loader2, Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { TIER_ORDER } from "@mindmom/shared";
import { LogoMark } from "@/components/brand/logo";
import { PhoneFrame } from "@/components/ios/phone-frame";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Kbd } from "@/components/ui/kbd";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toaster";
import { TierChip } from "@/components/ui/chip";
import { assessTextSync } from "@/lib/safety";
import { ClinicFrame, LiveFeed, useLiveFeed } from "./clinic-pane";
import { JudgeNote } from "./judge";
import { MotherPhone, prosodyNumberCount } from "./mother-phone";
import { ResultsDrawer } from "./results-drawer";
import { Timeline } from "./timeline";
import { epdsItems, milestones, pick, type DemoEvent, type DemoPayload, type DemoPersona } from "./types";

const BASE_MS = 700; // one day per 0.7 s at 1×
type Speed = "0.5" | "1" | "2";

export function DemoRoom() {
  const t = useTranslations("demo");
  const [data, setData] = React.useState<DemoPayload | null>(null);
  const [loadErr, setLoadErr] = React.useState(false);
  const [personaId, setPersonaId] = React.useState("meera");
  const [dayBy, setDayBy] = React.useState<Record<string, number>>({});
  const [eventsBy, setEventsBy] = React.useState<Record<string, DemoEvent[]>>({});
  const [motherBy, setMotherBy] = React.useState<Record<string, string>>({});
  const [playing, setPlaying] = React.useState(false);
  const [speed, setSpeed] = React.useState<Speed>("1");
  const [judge, setJudge] = React.useState(false);
  const [resultsOpen, setResultsOpen] = React.useState(false);
  const [authed, setAuthed] = React.useState(false);
  const [nonce, setNonce] = React.useState(0);
  const [reset, setReset] = React.useState<{ step: number } | null>(null);
  const [syncing, setSyncing] = React.useState(false);
  const [phoneScale, setPhoneScale] = React.useState(0.82);

  // ---------- bootstrap: staff session + data ----------
  const load = React.useCallback(async () => {
    try {
      const r = await fetch("/api/demo", { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as DemoPayload;
      setData(d);
      setMotherBy((m) => {
        const next = { ...m };
        for (const p of d.personas) if (p.motherId) next[p.id] = p.motherId;
        return next;
      });
      setLoadErr(false);
    } catch {
      setLoadErr(true);
    }
  }, []);

  React.useEffect(() => {
    void fetch("/api/auth/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role: "clinician", name: "Dr. Demo" }) })
      .then((r) => setAuthed(r.ok))
      .catch(() => setAuthed(false));
    void load();
  }, [load]);

  React.useEffect(() => {
    const fit = () => setPhoneScale(Math.max(0.5, Math.min(0.95, (window.innerHeight - 64 - 24 - 84) / 876)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  const personas = data?.personas ?? [];
  const persona: DemoPersona | undefined = personas.find((p) => p.id === personaId) ?? personas[0];
  const total = persona?.totalDays ?? 56;
  const day = persona ? (dayBy[persona.id] ?? 1) : 1;
  const ms = React.useMemo(() => (persona ? milestones(persona) : null), [persona]);
  const today = persona?.days.find((d) => d.day === day) ?? null;
  const events = persona ? (eventsBy[persona.id] ?? []) : [];
  const motherId = persona ? (motherBy[persona.id] ?? persona.motherId) : null;

  // On-device safety layer, same code the PWA runs: text crisis OR EPDS item 10.
  const crisisToday = React.useMemo(() => {
    if (!today) return false;
    const items = epdsItems(today.epds ?? null);
    const text = today.checkIn?.text ?? "";
    return (!!items && (items[9] ?? 0) > 0) || (!!text && assessTextSync(text).crisis);
  }, [today]);

  // ---------- replay scheduler: debounced, one in flight, coalesces to the latest target ----------
  const want = React.useRef<{ persona: string; day: number } | null>(null);
  const inflight = React.useRef(false);
  const lastErr = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const synced = React.useRef<Record<string, number>>({});

  const pump = React.useCallback(async () => {
    if (inflight.current || !want.current) return;
    const job = want.current;
    want.current = null;
    if (synced.current[job.persona] === job.day) return void pump();
    inflight.current = true;
    setSyncing(true);
    try {
      const r = await fetch("/api/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "replay", persona: job.persona, day: job.day }) });
      if (!r.ok) throw new Error(`replay ${r.status}`);
      const res = (await r.json()) as { motherId: string; day: number; events: DemoEvent[] };
      synced.current[job.persona] = res.day;
      setMotherBy((m) => (m[job.persona] === res.motherId ? m : { ...m, [job.persona]: res.motherId }));
      setEventsBy((all) => {
        const keep = (all[job.persona] ?? []).filter((e) => e.day <= res.day);
        const seen = new Set(keep.map((e) => `${e.kind}:${e.day}`));
        for (const e of res.events) if (!seen.has(`${e.kind}:${e.day}`)) keep.push(e);
        return { ...all, [job.persona]: keep.sort((a, b) => a.day - b.day) };
      });
    } catch {
      if (Date.now() - lastErr.current > 4000) {
        lastErr.current = Date.now();
        toast.error(t("toast.replayFailed"), { description: t("toast.replayFailedBody") });
      }
    } finally {
      inflight.current = false;
      setSyncing(!!want.current);
      if (want.current) void pump();
    }
  }, [t]);

  const schedule = React.useCallback(
    (p: string, d: number, delay = 220) => {
      want.current = { persona: p, day: d };
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void pump(), delay);
    },
    [pump],
  );

  const setDay = React.useCallback(
    (d: number) => {
      if (!persona) return;
      const next = Math.max(1, Math.min(total, d));
      setDayBy((m) => ({ ...m, [persona.id]: next }));
      schedule(persona.id, next);
    },
    [persona, total, schedule],
  );

  // replay the selected persona to its current day once data + session are ready / on persona switch
  React.useEffect(() => {
    if (persona && authed) schedule(persona.id, dayBy[persona.id] ?? 1, 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persona?.id, authed]);

  // ---------- playback ----------
  React.useEffect(() => {
    if (!playing || !persona) return;
    const id = setInterval(() => {
      setDayBy((m) => {
        const cur = m[persona.id] ?? 1;
        if (cur >= total) {
          setPlaying(false);
          return m;
        }
        schedule(persona.id, cur + 1, 60);
        return { ...m, [persona.id]: cur + 1 };
      });
    }, BASE_MS / Number(speed));
    return () => clearInterval(id);
  }, [playing, speed, persona, total, schedule]);

  // ---------- keyboard ----------
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "TEXTAREA" || el.isContentEditable || (el.tagName === "INPUT" && (el as HTMLInputElement).type !== "range"))) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const inRange = el?.tagName === "INPUT";
      const inRadio = el?.getAttribute("role") === "radio";
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !inRange && !inRadio) {
        e.preventDefault();
        setPlaying(false);
        setDay(day + (e.key === "ArrowRight" ? 1 : -1));
      } else if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "j" || e.key === "J") {
        setJudge((j) => !j);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [day, setDay]);

  // ---------- reset ----------
  const doReset = async () => {
    setPlaying(false);
    setReset({ step: 0 });
    const steps = [900, 2600, 5200];
    const timers = steps.map((ms, i) => setTimeout(() => setReset((r) => (r && r.step < i + 1 ? { step: i + 1 } : r)), ms));
    try {
      const r = await fetch("/api/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "reset" }) });
      if (!r.ok) throw new Error(String(r.status));
      const res = (await r.json()) as { cohort: number; personas: string[] };
      synced.current = {};
      setEventsBy({});
      setDayBy({});
      setReset({ step: 4 });
      await load();
      setNonce((n) => n + 1);
      if (persona) schedule(persona.id, 1, 10);
      toast.success(t("toast.resetDone", { n: res.cohort }));
    } catch {
      toast.error(t("toast.resetFailed"));
    } finally {
      timers.forEach(clearTimeout);
      setTimeout(() => setReset(null), 500);
    }
  };

  const feed = useLiveFeed(authed);
  const nameOf = React.useCallback(
    (id: string) => {
      const pid = Object.entries(motherBy).find(([, m]) => m === id)?.[0];
      return pid ? (personas.find((p) => p.id === pid)?.name ?? null) : null;
    },
    [motherBy, personas],
  );

  // ---------- derived judge facts (all from data) ----------
  const auroc = pick<number>(data?.metrics, "test.lightgbm.auroc");
  const brier = pick<number>(data?.metrics, "test.lightgbm.brier");
  const elevatedThr = pick<number>(data?.metrics, "thresholds.elevated") ?? null;
  const score = today?.score ?? null;
  const baselineDays = score?.drift.baselineDays;
  const driftSignals = (score?.drift.signals ?? []).filter((s) => s.changePointProb >= 0.5 || s.sustainedDays > 0).map((s) => SIGNAL_LABEL[s.signal] ?? s.signal);
  const nNumbers = prosodyNumberCount(today?.checkIn?.prosody);
  const tierRank = score ? TIER_ORDER[score.tier] : 0;

  if (!data) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg text-ink">
        {loadErr ? (
          <div className="text-center">
            <p className="text-title-3">{t("loadError")}</p>
            <Button className="mt-4" onClick={() => void load()}>
              {t("retry")}
            </Button>
          </div>
        ) : (
          <Loader2 className="size-8 animate-spin text-ink-muted" aria-label={t("loading")} />
        )}
      </div>
    );
  }

  return (
    <div className="flex h-dvh min-h-[760px] flex-col overflow-hidden bg-bg text-ink">
      {/* ---------- header ---------- */}
      <header className="flex h-16 shrink-0 items-center gap-4 border-b border-border px-5">
        <div className="flex items-center gap-2.5">
          <LogoMark size={26} />
          <span className="text-headline font-semibold tracking-tight">
            MindMom <span className="text-ink-subtle">·</span> <span className="text-ink-muted">{t("title")}</span>
          </span>
          <span className="ml-1 flex items-center gap-1.5 rounded-pill bg-tier-urgent-soft px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-tier-urgent">
            <span className="size-1.5 animate-pulse rounded-full bg-current" /> {t("live")}
          </span>
        </div>
        <div className="mx-auto">
          <SegmentedControl
            aria-label={t("persona")}
            value={persona?.id ?? "meera"}
            onValueChange={(v) => {
              setPlaying(false);
              setPersonaId(v);
            }}
            options={personas.map((p) => ({
              value: p.id,
              label: (
                <span className="flex items-baseline gap-1.5 px-1">
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-[12px] font-normal text-ink-subtle">{t(`story.${p.id}.tag`)}</span>
                </span>
              ),
            }))}
          />
        </div>
        <span className="flex items-center gap-1.5 rounded-pill bg-tier-watch-soft px-3 py-1.5 text-footnote font-medium text-tier-watch" title={t("disclaimerLong")}>
          <Database className="size-3.5" /> {t("disclaimer")}
        </span>
        <label className="flex cursor-pointer items-center gap-2 text-footnote font-medium text-ink-muted">
          <Switch checked={judge} onCheckedChange={setJudge} aria-label={t("judge")} />
          {t("judge")} <Kbd>J</Kbd>
        </label>
        <Button variant="secondary" size="sm" leadingIcon={<BarChart3 />} onClick={() => setResultsOpen(true)}>
          {t("resultsBtn")}
        </Button>
        <Button variant="outline" size="sm" leadingIcon={<RotateCcw />} onClick={() => void doReset()} disabled={!!reset} data-testid="demo-reset">
          {t("reset")}
        </Button>
      </header>

      {/* ---------- split screen ---------- */}
      <main className="grid min-h-0 flex-1 grid-cols-[auto_1fr] gap-5 px-5 pb-4 pt-4">
        {/* LEFT: mother's phone */}
        <div className="relative flex flex-col items-center">
          <p className="mb-2 text-caption font-semibold uppercase tracking-[0.14em] text-ink-subtle">{t("motherView")}</p>
          <PhoneFrame theme="mother" scale={phoneScale} time={today?.checkIn?.at?.slice(11, 16) ?? "9:41"}>
            {persona && <MotherPhone persona={persona} day={today} crisis={crisisToday} />}
          </PhoneFrame>
          <JudgeNote show={judge && !!today?.checkIn?.prosody && !crisisToday} n={1} className="bottom-1 left-1/2 w-[330px] -translate-x-1/2" side="up">
            {t.rich("judgeNotes.audio", { n: nNumbers, b: (c) => <b>{c}</b> })}
          </JudgeNote>
          <JudgeNote show={judge && crisisToday} n={5} className="bottom-1 left-1/2 w-[330px] -translate-x-1/2" side="up">
            {t.rich("judgeNotes.hard", { b: (c) => <b>{c}</b> })}
          </JudgeNote>
        </div>

        {/* RIGHT: care-team side */}
        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          <div className="grid min-h-0 flex-1 grid-cols-[1fr_300px] gap-4">
            <div className="relative flex min-h-0 flex-col">
              <p className="mb-2 flex items-center justify-between text-caption font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                <span>{t("clinicView")}</span>
                <span className="normal-case tracking-normal text-ink-muted">{persona && t(`story.${persona.id}.line`)}</span>
              </p>
              <ClinicFrame motherId={motherId} nonce={nonce} />
            <JudgeNote show={judge && baselineDays != null && day > (baselineDays ?? 0)} n={2} className="bottom-4 left-4" side="left">
              {t.rich("judgeNotes.baseline", { n: baselineDays ?? 0, b: (c) => <b>{c}</b> })}
            </JudgeNote>
            <JudgeNote show={judge && !!score?.drift.drifting && driftSignals.length > 0} n={3} className="bottom-[92px] left-4" side="left">
              {t.rich("judgeNotes.drift", { s: driftSignals.join(" + "), b: (c) => <b>{c}</b> })}
            </JudgeNote>
              <JudgeNote show={judge} n={6} className="left-4 top-[60px]" side="up">
                {t.rich("judgeNotes.audit", { b: (c) => <b>{c}</b> })}
              </JudgeNote>
            </div>
            <div className="relative flex min-h-0 flex-col gap-3">
              <p className="mb-[-4px] text-caption font-semibold uppercase tracking-[0.14em] text-ink-subtle">{t("modelToday")}</p>
              <div className="rounded-lg bg-surface p-3.5 ring-1 ring-border" data-testid="model-today">
                {score ? (
                  <>
                    <div className="flex items-center justify-between">
                      <TierChip tier={score.tier} label={t(`tier.${score.tier}`)} size="lg" />
                      <span className="tabular font-mono text-[13px] text-ink-muted">
                        p={score.probability.toFixed(2)} <span className="text-ink-subtle">[{score.ciLow.toFixed(2)}–{score.ciHigh.toFixed(2)}]</span>
                      </span>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {score.explanations.slice(0, tierRank >= 1 ? 3 : 2).map((x) => (
                        <li key={x.text} className="flex gap-2 text-[12.5px] leading-snug text-ink-muted">
                          <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", x.direction === "raises" ? "bg-tier-elevated" : "bg-tier-low")} />
                          {x.text}
                        </li>
                      ))}
                    </ul>
                    {score.drift.drifting && (
                      <p className="mt-2 rounded-md bg-tier-watch-soft px-2 py-1 font-mono text-[11px] text-tier-watch">
                        {t("driftOn", { s: driftSignals.join(" + ") || "–" })}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-footnote text-ink-subtle">{t("noScore")}</p>
                )}
              </div>
              <LiveFeed items={feed.items} status={authed ? feed.status : "down"} nameOf={nameOf} focusId={motherId} />
              <JudgeNote show={judge && auroc != null} n={4} className="left-[-344px] top-8" side="right">
                {t.rich("judgeNotes.model", { auroc: auroc?.toFixed(3) ?? "", brier: brier?.toFixed(3) ?? "", b: (c) => <b>{c}</b> })}
              </JudgeNote>
            </div>
          </div>

          {/* ---------- time travel ---------- */}
          <section className="relative shrink-0 rounded-lg bg-surface px-4 pb-2 pt-3 ring-1 ring-border" aria-label={t("timeTravel")}>
            <div className="mb-1 flex items-center gap-3">
              <Button
                variant="primary"
                size="icon"
                onClick={() => {
                  if (day >= total) setDay(1);
                  setPlaying((p) => !p);
                }}
                aria-label={playing ? t("pause") : t("play")}
                data-testid="demo-play"
              >
                {playing ? <Pause /> : <Play />}
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setDay(day - 1)} aria-label={t("prev")}>
                <ChevronLeft />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setDay(day + 1)} aria-label={t("next")}>
                <ChevronRight />
              </Button>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-[44px] leading-none tracking-tight tabular" data-testid="demo-day">
                  {t("dayN", { n: day })}
                </span>
                <span className="text-subhead text-ink-subtle">
                  / {total} · {t("weekN", { n: Math.ceil(day / 7) })}
                </span>
              </div>
              <span className={cn("ml-2 flex items-center gap-1.5 font-mono text-[11px] text-ink-subtle transition-opacity", syncing ? "opacity-100" : "opacity-0")}>
                <Loader2 className="size-3 animate-spin" /> {t("syncing")}
              </span>
              <span className="flex-1" />
              <span className="hidden text-footnote text-ink-subtle xl:inline">
                <Kbd>←</Kbd> <Kbd>→</Kbd> {t("keys.step")} · <Kbd>Space</Kbd> {t("keys.play")}
              </span>
              <SegmentedControl
                size="sm"
                aria-label={t("speed")}
                value={speed}
                onValueChange={setSpeed}
                options={[
                  { value: "0.5", label: "0.5×" },
                  { value: "1", label: "1×" },
                  { value: "2", label: "2×" },
                ]}
              />
            </div>
            {persona && ms && (
              <Timeline
                days={persona.days}
                total={total}
                day={day}
                onDay={(d) => {
                  setPlaying(false);
                  setDay(d);
                }}
                ms={ms}
                events={events}
                elevatedThreshold={elevatedThr}
                labels={{
                  risk: t("chart.risk"),
                  epds: t("chart.epds"),
                  cutoff: t("chart.cutoff"),
                  elevatedLine: t("chart.elevatedLine"),
                  drift: t("chart.drift"),
                  epdsWeek: t("chart.epdsWeek"),
                  firstWatch: t("chart.firstWatch"),
                  firstElevated: t("chart.firstElevated"),
                  epds13: t("chart.epds13"),
                  crisis: t("chart.crisis"),
                  alert: t("chart.alert"),
                  lead: (n) => t("chart.lead", { n }),
                  leadSub: t("chart.leadSub"),
                  waiting: (n) => t("chart.waiting", { n }),
                  slider: t("chart.slider"),
                }}
              />
            )}
          </section>
        </div>
      </main>

      <ResultsDrawer open={resultsOpen} onClose={() => setResultsOpen(false)} metrics={data.metrics} fairness={data.fairness} />
      <ResetOverlay state={reset} cohortSize={data.cohortSize} />
      {!motherId && !reset && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center">
          <div className="pointer-events-auto flex items-center gap-3 rounded-pill bg-surface-raised px-4 py-2 shadow-lg ring-1 ring-border">
            <Sparkles className="size-4 text-accent" />
            <span className="text-subhead">{t("firstRun")}</span>
            <Button size="sm" onClick={() => void doReset()}>
              {t("reset")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

const SIGNAL_LABEL: Record<string, string> = {
  mood: "mood",
  sleep: "sleep",
  energy: "energy",
  language: "language",
  voice: "voice",
  wearableSleep: "band sleep",
  wearableHrv: "HRV",
  wearableSteps: "steps",
  wearableRestingHr: "resting HR",
};

function ResetOverlay({ state, cohortSize }: { state: { step: number } | null; cohortSize: number }) {
  const t = useTranslations("demo.resetting");
  const steps = [t("wipe"), t("cohort", { n: cohortSize }), t("personas"), t("alerts"), t("done")];
  return (
    <AnimatePresence>
      {state && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" aria-live="polite">
          <motion.div initial={{ y: 12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} className="w-[440px] rounded-xl bg-surface p-6 shadow-lg ring-1 ring-border">
            <p className="text-title-3 font-semibold">{t("title")}</p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-pill bg-surface-sunken">
              <motion.div className="h-full bg-accent" animate={{ width: `${Math.min(100, ((state.step + 0.5) / steps.length) * 100)}%` }} transition={{ duration: 0.6 }} />
            </div>
            <ol className="mt-4 space-y-2">
              {steps.map((s, i) => (
                <li key={s} className={cn("flex items-center gap-2.5 text-subhead", i < state.step ? "text-ink" : i === state.step ? "text-ink" : "text-ink-subtle")}>
                  {i < state.step ? (
                    <span className="grid size-5 place-items-center rounded-full bg-tier-low-soft text-[11px] text-tier-low">✓</span>
                  ) : i === state.step ? (
                    <Loader2 className="size-5 animate-spin text-accent" />
                  ) : (
                    <span className="size-5 rounded-full ring-1 ring-border" />
                  )}
                  {s}
                </li>
              ))}
            </ol>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
