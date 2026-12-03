"use client";

import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import * as React from "react";
import { cn } from "@/components/ui/cn";
import { epdsTotal, type DemoDay, type DemoEvent, type Milestones } from "./types";

const PAD_L = 44;
const PAD_R = 44;
const CHART_H = 150;
const TRACK_H = 96;

const P_MIN = 0.005;
const logY = (p: number, h: number) => {
  const v = Math.log10(Math.max(P_MIN, Math.min(1, p)));
  const lo = Math.log10(P_MIN);
  return h - ((v - lo) / (0 - lo)) * h;
};
const epdsY = (e: number, h: number) => h - (Math.min(30, e) / 30) * h;

function useWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [w, setW] = React.useState(900);
  React.useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => e && setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const ALERT_COLOR: Record<string, string> = {
  hard_crisis: "var(--color-tier-urgent)",
  elevated: "var(--color-tier-elevated)",
  drift: "var(--color-tier-watch)",
  watch: "var(--color-tier-watch)",
};

export interface TimelineLabels {
  risk: string;
  epds: string;
  cutoff: string;
  elevatedLine: string;
  drift: string;
  epdsWeek: string;
  firstWatch: string;
  firstElevated: string;
  epds13: string;
  crisis: string;
  alert: string;
  lead: (n: number) => string;
  leadSub: string;
  waiting: (n: number) => string;
  slider: string;
}

export function Timeline({
  days,
  total,
  day,
  onDay,
  ms,
  events,
  elevatedThreshold,
  labels,
}: {
  days: DemoDay[];
  total: number;
  day: number;
  onDay: (d: number) => void;
  ms: Milestones;
  events: DemoEvent[];
  elevatedThreshold: number | null;
  labels: TimelineLabels;
}) {
  const reduce = useReducedMotion();
  const [ref, W] = useWidth<HTMLDivElement>();
  const innerW = Math.max(100, W - PAD_L - PAD_R);
  const x = React.useCallback((d: number) => PAD_L + ((d - 1) / Math.max(1, total - 1)) * innerW, [innerW, total]);
  const sorted = React.useMemo(() => [...days].sort((a, b) => a.day - b.day), [days]);

  const riskPts = sorted.filter((d) => d.score).map((d) => [d.day, d.score!.probability] as const);
  const path = (pts: readonly (readonly [number, number])[]) =>
    pts.map(([d, p], i) => `${i ? "L" : "M"}${x(d).toFixed(1)},${logY(p, CHART_H).toFixed(1)}`).join("");
  const past = riskPts.filter(([d]) => d <= day);
  const ciBand = sorted.filter((d) => d.score && d.day <= day);
  const bandPath =
    ciBand.length > 1
      ? ciBand.map((d, i) => `${i ? "L" : "M"}${x(d.day).toFixed(1)},${logY(d.score!.ciHigh, CHART_H).toFixed(1)}`).join("") +
        [...ciBand].reverse().map((d) => `L${x(d.day).toFixed(1)},${logY(d.score!.ciLow, CHART_H).toFixed(1)}`).join("") +
        "Z"
      : "";

  // contiguous drift runs (up to current day)
  const driftRuns: [number, number][] = [];
  for (const d of sorted) {
    if (d.day > day || !d.score?.drift.drifting) continue;
    const last = driftRuns[driftRuns.length - 1];
    if (last && last[1] === d.day - 1) last[1] = d.day;
    else driftRuns.push([d.day, d.day]);
  }

  const epdsPts = sorted.filter((d) => d.epds).map((d) => [d.day, epdsTotal(d.epds)!] as const);
  const epdsPast = epdsPts.filter(([d]) => d <= day);
  const cur = sorted.find((d) => d.day === day);

  const reached = (d: number | null) => d != null && day >= d;
  const showBracket = ms.leadDays != null && ms.firstElevated != null && ms.firstEpds13 != null && reached(ms.firstEpds13) && ms.firstEpds13 !== ms.crisisDay;
  const waitingFor = ms.firstElevated != null && ms.firstEpds13 != null && reached(ms.firstElevated) && !reached(ms.firstEpds13) ? day - ms.firstElevated : null;

  const alertMarks = events.filter((e) => ["hard_crisis", "elevated", "drift", "watch"].includes(e.kind) && e.day <= day);
  const ticks = Array.from({ length: Math.floor(total / 7) + 1 }, (_, i) => i * 7).filter((d) => d >= 1 || d === 0).map((d) => Math.max(1, d));

  return (
    <div ref={ref} className="relative select-none">
      {/* ---------- chart ---------- */}
      <svg width={W} height={CHART_H + 28} className="block overflow-visible" aria-hidden>
        <g transform="translate(0,14)">
          {/* week grid */}
          {ticks.map((d) => (
            <line key={d} x1={x(d)} x2={x(d)} y1={0} y2={CHART_H} stroke="var(--color-border)" strokeDasharray="2 4" />
          ))}
          {driftRuns.map(([a, b]) => (
            <rect key={a} x={x(a) - 4} width={Math.max(8, x(b) - x(a) + 8)} y={0} height={CHART_H} fill="var(--color-tier-watch)" opacity={0.09} rx={4} />
          ))}
          {driftRuns[0] && (
            <text x={x(driftRuns[0][0]) + 6} y={12} className="fill-tier-watch font-mono text-[11px] uppercase tracking-wider">
              {labels.drift}
            </text>
          )}
          {/* EPDS cutoff 13 */}
          <line x1={PAD_L} x2={W - PAD_R} y1={epdsY(13, CHART_H)} y2={epdsY(13, CHART_H)} stroke="var(--color-lilac)" strokeDasharray="6 5" strokeWidth={1.5} opacity={0.8} />
          <text x={W - PAD_R + 6} y={epdsY(13, CHART_H) + 4} className="fill-lilac font-mono text-[11px]">13</text>
          <text x={W - PAD_R - 4} y={epdsY(13, CHART_H) - 6} textAnchor="end" className="fill-lilac font-mono text-[11px]">
            {labels.cutoff}
          </text>
          {/* model elevated threshold */}
          {elevatedThreshold != null && (
            <>
              <line x1={PAD_L} x2={W - PAD_R} y1={logY(elevatedThreshold, CHART_H)} y2={logY(elevatedThreshold, CHART_H)} stroke="var(--color-tier-elevated)" strokeDasharray="2 4" strokeWidth={1.25} opacity={0.75} />
              <text x={PAD_L + 6} y={logY(elevatedThreshold, CHART_H) - 6} className="fill-tier-elevated font-mono text-[11px]">
                {labels.elevatedLine}
              </text>
            </>
          )}
          {/* ghost future risk */}
          <path d={path(riskPts)} fill="none" stroke="var(--color-ink-subtle)" strokeWidth={1.25} opacity={0.22} strokeDasharray="3 4" />
          {bandPath && <path d={bandPath} fill="var(--color-accent)" opacity={0.13} />}
          <path d={path(past)} fill="none" stroke="var(--color-accent)" strokeWidth={2.75} strokeLinejoin="round" strokeLinecap="round" />
          {/* EPDS weekly */}
          {epdsPast.length > 1 && (
            <path
              d={epdsPast.map(([d, e], i) => `${i ? "L" : "M"}${x(d)},${epdsY(e, CHART_H)}`).join("")}
              fill="none"
              stroke="var(--color-lilac)"
              strokeWidth={2}
            />
          )}
          {epdsPts.map(([d, e]) => (
            <g key={d} opacity={d <= day ? 1 : 0.18}>
              <rect x={x(d) - 5} y={epdsY(e, CHART_H) - 5} width={10} height={10} rx={2} fill={d <= day ? "var(--color-lilac)" : "none"} stroke="var(--color-lilac)" strokeWidth={1.5} transform={`rotate(45 ${x(d)} ${epdsY(e, CHART_H)})`} />
              {d <= day && (
                <text x={x(d)} y={epdsY(e, CHART_H) - 10} textAnchor="middle" className="fill-lilac font-mono text-[11px] font-semibold">
                  {e}
                </text>
              )}
            </g>
          ))}
          {/* current-day cursor */}
          <line x1={x(day)} x2={x(day)} y1={-6} y2={CHART_H} stroke="var(--color-ink)" strokeWidth={1} opacity={0.35} />
          {cur?.score && (
            <circle cx={x(day)} cy={logY(cur.score.probability, CHART_H)} r={5.5} fill="var(--color-accent)" stroke="var(--color-bg)" strokeWidth={2} />
          )}
          {/* axes labels */}
          <text x={PAD_L - 8} y={4} textAnchor="end" className="fill-accent font-mono text-[11px]">1.0</text>
          <text x={PAD_L - 8} y={CHART_H} textAnchor="end" className="fill-accent font-mono text-[11px]">.005</text>
          <text x={W - PAD_R + 6} y={4} className="fill-lilac font-mono text-[11px]">30</text>
          <text x={W - PAD_R + 6} y={CHART_H} className="fill-lilac font-mono text-[11px]">0</text>
        </g>
      </svg>
      <div className="pointer-events-none absolute left-[44px] top-0 flex gap-4 font-mono text-[11px] uppercase tracking-wider">
        <span className="flex items-center gap-1.5 text-accent">
          <span className="h-0.5 w-4 rounded bg-accent" /> {labels.risk}
        </span>
        <span className="flex items-center gap-1.5 text-lilac">
          <span className="size-2 rotate-45 rounded-[1px] bg-lilac" /> {labels.epds}
        </span>
      </div>

      {/* waiting counter: model has flagged, EPDS not yet */}
      <AnimatePresence>
        {waitingFor != null && waitingFor > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute rounded-md bg-tier-elevated-soft px-3 py-1.5 font-mono text-[12px] text-tier-elevated ring-1 ring-tier-elevated/40"
            style={{ left: Math.min(W - 280, x(ms.firstElevated!) + 10), top: 26 }}
          >
            {labels.waiting(waitingFor)}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------- track + markers + slider ---------- */}
      <div className="relative" style={{ height: TRACK_H }}>
        <svg width={W} height={TRACK_H} className="absolute inset-0 overflow-visible" aria-hidden>
          {/* lead bracket */}
          <AnimatePresence>
            {showBracket && (
              <motion.g key="bracket" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <motion.path
                  d={`M${x(ms.firstElevated!)},${30} L${x(ms.firstElevated!)},${14} L${x(ms.firstEpds13!)},${14} L${x(ms.firstEpds13!)},${30}`}
                  fill="none"
                  stroke="var(--color-tier-elevated)"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </motion.g>
            )}
          </AnimatePresence>
          {/* rail */}
          <rect x={PAD_L} y={44} width={innerW} height={8} rx={4} fill="var(--color-surface-sunken)" />
          <rect x={PAD_L} y={44} width={Math.max(0, x(day) - PAD_L)} height={8} rx={4} fill="var(--color-ink)" opacity={0.85} />
          {ticks.map((d, i) => (
            <text key={d} x={x(d)} y={TRACK_H - 6} textAnchor="middle" className="fill-ink-subtle font-mono text-[11px]">
              {i === 0 ? "d1" : `w${i}`}
            </text>
          ))}
          {/* EPDS week dots */}
          {ms.epdsDays.map((e) => (
            <circle key={e.day} cx={x(e.day)} cy={48} r={e.day === ms.firstEpds13 && reached(e.day) ? 7 : 4.5} fill={reached(e.day) ? "var(--color-lilac)" : "var(--color-bg)"} stroke="var(--color-lilac)" strokeWidth={1.5} />
          ))}
          {/* alerts fired (from replay events) */}
          {alertMarks.map((e, i) => (
            <path key={`${e.kind}-${e.day}-${i}`} d={`M${x(e.day) - 6},${66} L${x(e.day) + 6},${66} L${x(e.day)},${58} Z`} fill={ALERT_COLOR[e.kind]} />
          ))}
        </svg>

        {/* labelled milestone pins */}
        {layoutPins([
          { key: "watch", show: reached(ms.firstWatch) && ms.firstWatch !== ms.firstElevated, day: ms.firstWatch, tone: "watch", label: labels.firstWatch, preferLow: true },
          { key: "elevated", show: reached(ms.firstElevated), day: ms.firstElevated, tone: "elevated", label: labels.firstElevated },
          { key: "epds13", show: reached(ms.firstEpds13) && ms.firstEpds13 !== ms.crisisDay, day: ms.firstEpds13, tone: "lilac", label: labels.epds13 },
          { key: "crisis", show: reached(ms.crisisDay), day: ms.crisisDay, tone: "urgent", label: labels.crisis },
        ], x).map((p) => (
          <Pin key={p.key} show x={p.x} tone={p.tone} label={p.label} sub={`d${p.day}`} low={p.low} />
        ))}

        <AnimatePresence>
          {showBracket && (
            <motion.div
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 18, delay: reduce ? 0 : 0.5 }}
              className="absolute -top-[34px] z-10 -translate-x-1/2 whitespace-nowrap rounded-pill bg-tier-elevated px-4 py-1.5 text-center text-[15px] font-semibold text-[#1C0F0A] shadow-lg"
              style={{ left: (x(ms.firstElevated!) + x(ms.firstEpds13!)) / 2 }}
              data-testid="lead-bracket"
            >
              {labels.lead(ms.leadDays!)}
              <span className="ml-2 font-normal opacity-80">{labels.leadSub}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <input
          type="range"
          min={1}
          max={total}
          step={1}
          value={day}
          aria-label={labels.slider}
          aria-valuetext={`Day ${day}`}
          onChange={(e) => onDay(Number(e.target.value))}
          className={cn(
            "demo-slider absolute top-[30px] h-9 cursor-pointer appearance-none bg-transparent",
            "[&::-webkit-slider-runnable-track]:h-9 [&::-webkit-slider-runnable-track]:bg-transparent",
            "[&::-webkit-slider-thumb]:mt-[4px] [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-bg [&::-webkit-slider-thumb]:bg-ink [&::-webkit-slider-thumb]:shadow-lg",
            "[&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-bg [&::-moz-range-thumb]:bg-ink",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          )}
          style={{ left: PAD_L - 14, width: innerW + 28 }}
        />
      </div>
    </div>
  );
}

const PIN_TONE = {
  watch: "bg-tier-watch-soft text-tier-watch ring-tier-watch/40",
  elevated: "bg-tier-elevated-soft text-tier-elevated ring-tier-elevated/50",
  urgent: "bg-tier-urgent-soft text-tier-urgent ring-tier-urgent/50",
  lilac: "bg-lilac-soft text-lilac-ink ring-lilac/50",
} as const;

interface PinSpec {
  key: string;
  show: boolean;
  day: number | null;
  tone: keyof typeof PIN_TONE;
  label: string;
  preferLow?: boolean;
}

/** Greedy two-row layout: a pin drops to the other row whenever its label would overlap a neighbour's. */
export function layoutPins(specs: PinSpec[], x: (d: number) => number) {
  const est = (s: PinSpec) => (s.label.length + 4) * 7 + 18; // approx label width in px at 12px font
  const rows: Record<"top" | "low", number> = { top: -Infinity, low: -Infinity }; // right edge of last pin per row
  return specs
    .filter((s) => s.show && s.day != null)
    .map((s) => ({ ...s, day: s.day!, x: x(s.day!) }))
    .sort((a, b) => a.x - b.x)
    .map((p) => {
      const half = est(p) / 2;
      const order: ("top" | "low")[] = p.preferLow ? ["low", "top"] : ["top", "low"];
      const fit = order.find((r) => p.x - half > rows[r] + 6);
      const row = fit ?? (rows.top <= rows.low ? "top" : "low");
      rows[row] = p.x + half;
      return { ...p, low: row === "low" };
    });
}

function Pin({ show, x, tone, label, sub, low }: { show: boolean; x: number; tone: keyof typeof PIN_TONE; label: string; sub: string; low?: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className={cn("pointer-events-none absolute z-[5] -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-0.5 text-[12px] font-semibold ring-1", PIN_TONE[tone])}
          style={{ left: x, top: low ? 70 : -2 }}
        >
          {label} <span className="font-mono font-normal opacity-75">{sub}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
