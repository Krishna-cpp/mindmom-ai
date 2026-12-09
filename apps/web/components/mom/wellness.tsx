"use client";

import { Pause, Play } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { DisplayTitle, GlassCard, GlassPanel, MonoLabel } from "@/components/cinematic/glass";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/components/motion/lite";
import { BREATH_PATTERNS, breathPhase, cycleLength, type BreathPattern } from "@/lib/services/breathing";
import { recordWellnessSession } from "@/lib/services/garden";
import { DawnBackdrop } from "./dawn-backdrop";

const TOPICS = ["mindfulness", "relaxation", "selfCare", "sleep", "journaling"] as const;
const PATTERNS = ["box", "calm", "simple"] as const;
const CYCLES = 3;

export function Wellness({ motherId }: { motherId: string }) {
  const t = useTranslations("mom.wellness");
  const format = useFormatter();
  const reduced = useReducedMotion();
  const [pattern, setPattern] = useState<BreathPattern>("box");
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [audio, setAudio] = useState<"mindfulness" | "relaxation" | null>(null);
  const clock = useRef({ offset: 0, started: 0, credited: false });
  const cycle = cycleLength(pattern);
  const duration = cycle * CYCLES;
  const complete = elapsed >= duration;
  const { phase, secondsLeft } = breathPhase(pattern, elapsed);
  const position = elapsed % cycle;
  const phases = BREATH_PATTERNS[pattern];
  const outIndex = phases.findIndex(([name]) => name === "out");
  const outStart = phases.slice(0, outIndex).reduce((sum: number, [, seconds]) => sum + seconds, 0);
  const expansion = position < 4 ? position / 4 : Math.max(0, 1 - Math.max(0, position - outStart) / phases[outIndex]![1]);
  const finish = useCallback(() => {
    if (clock.current.credited) return;
    clock.current.credited = true;
    recordWellnessSession(motherId);
  }, [motherId]);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      const seconds = (clock.current.offset + performance.now() - clock.current.started) / 1000;
      setElapsed(Math.min(duration, seconds));
      if (seconds >= duration) {
        window.clearInterval(interval);
        setRunning(false);
        finish();
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [duration, finish, running]);

  function reset() {
    clock.current = { offset: 0, started: 0, credited: false };
    setElapsed(0);
    setRunning(false);
  }

  function toggle() {
    if (running) {
      clock.current.offset += performance.now() - clock.current.started;
      setElapsed(Math.min(duration, clock.current.offset / 1000));
      if (clock.current.offset >= duration * 1000) finish();
    } else {
      if (complete) reset();
      clock.current.started = performance.now();
    }
    setRunning(!running);
  }

  return (
    <main className="relative px-4 py-5 sm:px-0">
      <DawnBackdrop />
      <div className="relative space-y-3">
        <GlassPanel className="!p-4 sm:!p-6">
          <DisplayTitle size="lg" lead={t("title")} />
          <h2 className="mt-4 font-display text-2xl">{t("breathing")}</h2>
          <label htmlFor="breath-pattern" className="mt-3 block text-sm font-medium">{t("pattern")}</label>
          <select id="breath-pattern" value={pattern} onChange={(event) => {
            reset();
            setPattern(event.target.value as BreathPattern);
          }} className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-raised px-3">
            {PATTERNS.map((key) => <option key={key} value={key}>{t(`patterns.${key}`)}</option>)}
          </select>
          <div className="mt-3 rounded-2xl bg-[#302145] px-4 py-4 text-center text-white motion-reduce:bg-accent-soft motion-reduce:text-ink">
            {!reduced && (
              <div aria-hidden className="mx-auto grid h-32 place-items-center motion-reduce:hidden">
                <div className="size-24 rounded-full border border-[#e3d1f9]/65 bg-[radial-gradient(circle_at_35%_30%,#ddcff8,#8061a7_65%,#543c72)] shadow-[0_0_32px_#c4a5f96b] motion-safe:transition-transform motion-safe:duration-100 motion-safe:ease-linear"
                  style={{ transform: `scale(${.8 + (complete ? 0 : .42 * expansion)})` }} />
              </div>
            )}
            <p aria-live="polite" className="font-display text-2xl">{complete ? t("complete") : t(`phases.${phase}`)}</p>
            {!complete && <MonoLabel as="p" className="mt-1 tabular-nums">{t("seconds", { seconds: format.number(secondsLeft) })}</MonoLabel>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button className="flex-1" onClick={toggle}>{t(running ? "pause" : "start")}</Button>
            <Button variant="outline" onClick={reset}>{t("reset")}</Button>
          </div>
        </GlassPanel>
        {TOPICS.map((topic) => (
          <GlassCard as="section" key={topic} className="!p-4 sm:!p-6">
            <MonoLabel as="h2">{t(`topics.${topic}.title`)}</MonoLabel>
            <ul className="mt-2 list-disc space-y-2 ps-5 text-sm text-ink-muted">
              {(t.raw(`topics.${topic}.tips`) as string[]).map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
            {(topic === "mindfulness" || topic === "relaxation") && (
              <div className="mt-3">
                <p className="text-sm text-ink-muted">{t("simulated")}</p>
                <Button variant="outline" className="mt-2" onClick={() => setAudio(audio === topic ? null : topic)}
                  leadingIcon={audio === topic ? <Pause aria-hidden /> : <Play aria-hidden />}>
                  {t(audio === topic ? "audioPause" : "audioPlay")}
                </Button>
              </div>
            )}
          </GlassCard>
        ))}
      </div>
    </main>
  );
}
