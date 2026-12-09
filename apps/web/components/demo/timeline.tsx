"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";
import type { Milestones } from "./types";

/* Slim time-travel slider: rail, week ticks and ONE annotation — the
   "N days earlier" bracket (model flag → weekly EPDS ≥ 13) once reached. */

const PAD = 12;
const TRACK_H = 64;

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

export interface TimelineLabels {
  lead: (n: number) => string;
  leadSub: string;
  slider: string;
}

export function Timeline({
  total,
  day,
  onDay,
  ms,
  labels,
}: {
  total: number;
  day: number;
  onDay: (d: number) => void;
  ms: Milestones;
  labels: TimelineLabels;
}) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const innerW = Math.max(100, W - PAD * 2);
  const x = React.useCallback((d: number) => PAD + ((d - 1) / Math.max(1, total - 1)) * innerW, [innerW, total]);
  const reached = (d: number | null) => d != null && day >= d;
  const showBracket =
    ms.leadDays != null && ms.firstElevated != null && ms.firstEpds13 != null && reached(ms.firstEpds13) && ms.firstEpds13 !== ms.crisisDay;
  const ticks = Array.from({ length: Math.floor(total / 7) + 1 }, (_, i) => Math.max(1, i * 7));
  const RAIL_Y = 30;

  return (
    <div ref={ref} className="relative select-none" style={{ height: TRACK_H }}>
      <svg width={W} height={TRACK_H} className="absolute inset-0 overflow-visible" aria-hidden>
        {showBracket && (
          <path
            className="mm-enter"
            d={`M${x(ms.firstElevated!)},${RAIL_Y - 6} L${x(ms.firstElevated!)},${RAIL_Y - 14} L${x(ms.firstEpds13!)},${RAIL_Y - 14} L${x(ms.firstEpds13!)},${RAIL_Y - 6}`}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth={1.5}
          />
        )}
        <rect x={PAD} y={RAIL_Y - 2} width={innerW} height={4} rx={2} fill="var(--color-border)" />
        <rect x={PAD} y={RAIL_Y - 2} width={Math.max(0, x(day) - PAD)} height={4} rx={2} fill="var(--color-ink)" opacity={0.8} />
        {ticks.map((d, i) => (
          <text key={d} x={x(d)} y={TRACK_H - 4} textAnchor="middle" className="fill-ink-subtle font-mono text-[12px]">
            {i === 0 ? "d1" : `w${i}`}
          </text>
        ))}
      </svg>

      {showBracket && (
        <div
          className="mm-enter pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-[12px] font-medium text-accent"
          style={{ left: (x(ms.firstElevated!) + x(ms.firstEpds13!)) / 2, top: -6 }}
          data-testid="lead-bracket"
        >
          {labels.lead(ms.leadDays!)} <span className="font-normal text-ink-muted">{labels.leadSub}</span>
        </div>
      )}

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
          "absolute h-7 cursor-pointer appearance-none bg-transparent",
          "[&::-webkit-slider-runnable-track]:h-7 [&::-webkit-slider-runnable-track]:bg-transparent",
          "[&::-webkit-slider-thumb]:mt-[6px] [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-bg [&::-webkit-slider-thumb]:bg-ink",
          "[&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-bg [&::-moz-range-thumb]:bg-ink",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        )}
        style={{ left: PAD - 8, width: innerW + 16, top: RAIL_Y - 14 }}
      />
    </div>
  );
}

/* Pin layout helper (kept for its unit test; the slider no longer draws milestone pins). */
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
