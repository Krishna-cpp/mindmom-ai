"use client";

import { motion, useReducedMotion } from "@/components/motion/lite";
import * as React from "react";

export interface TrendPoint {
  date: Date;
  value: number | null; // 1..5 or null (no check-in that day)
}

const W = 340;
const H = 112;
const PAD_T = 14;
const PAD_B = 10;

/** Monotone-ish smooth path through points (Catmull-Rom → cubic Bézier, tension 0.5). */
function smooth(pts: [number, number][]) {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0]![0]},${pts[0]![1]}`;
  let d = `M${pts[0]![0]},${pts[0]![1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x},${Math.min(H - PAD_B, Math.max(PAD_T, c1y))} ${c2x},${Math.min(H - PAD_B, Math.max(PAD_T, c2y))} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/**
 * TrendChart — a soft single-series area chart of her own 1–5 self-reports.
 * Fixed range (1–5), no numbers on axes, no red. Tap/hover shows the day and the word she chose.
 * A visually hidden list carries the same information for screen readers.
 */
export function TrendChart({
  points,
  color,
  words,
  title,
  startLabel,
  endLabel,
  formatDay,
  emptyDayLabel,
}: {
  points: TrendPoint[];
  color: string;
  words: string[]; // 5 words for 1..5
  title: string;
  startLabel: string;
  endLabel: string;
  formatDay: (d: Date) => string;
  emptyDayLabel: string;
}) {
  const reduce = useReducedMotion();
  const id = React.useId().replace(/:/g, "");
  const [hover, setHover] = React.useState<number | null>(null);
  const n = points.length;
  const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => PAD_T + (1 - (v - 1) / 4) * (H - PAD_T - PAD_B);

  // Split into continuous runs so gaps (no check-in) don't draw a false line.
  const runs: [number, number][][] = [];
  let cur: [number, number][] = [];
  points.forEach((p, i) => {
    if (p.value == null) {
      if (cur.length) runs.push(cur);
      cur = [];
    } else cur.push([x(i), y(p.value)]);
  });
  if (cur.length) runs.push(cur);

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - r.left) / r.width;
    setHover(Math.max(0, Math.min(n - 1, Math.round(rel * (n - 1)))));
  };

  const hp = hover != null ? points[hover] : null;
  const tipLeft = hover != null ? Math.min(78, Math.max(22, (x(hover) / W) * 100)) : 0;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-28 w-full overflow-visible" preserveAspectRatio="none" role="img" aria-label={title}>
        <defs>
          <linearGradient id={`g-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.38" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* one recessive midline ("okay") — no numbers */}
        <line x1="0" x2={W} y1={y(3)} y2={y(3)} stroke="var(--mm-border)" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />
        {runs.map((run, ri) => {
          const line = smooth(run);
          const area = run.length > 1 ? `${line} L${run.at(-1)![0]},${H} L${run[0]![0]},${H} Z` : "";
          return (
            <g key={ri}>
              {area && (
                <motion.path
                  d={area}
                  fill={`url(#g-${id})`}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.9, delay: 0.2 }}
                />
              )}
              <motion.path
                d={line}
                fill="none"
                stroke={color}
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              />
            </g>
          );
        })}
        {hp && hp.value != null && (
          <line x1={x(hover!)} x2={x(hover!)} y1={0} y2={H} stroke="var(--mm-ink-subtle)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        )}
        <rect
          x="0"
          y="0"
          width={W}
          height={H}
          fill="transparent"
          className="touch-pan-y"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
        />
      </svg>
      {/* end dot rendered in HTML so it stays round under preserveAspectRatio=none */}
      {(() => {
        const lastIdx = [...points].map((p, i) => (p.value != null ? i : -1)).filter((i) => i >= 0).at(-1);
        const show = hover != null ? (hp?.value != null ? hover : undefined) : lastIdx;
        if (show == null) return null;
        const p = points[show]!;
        return (
          <span
            aria-hidden
            className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface-raised"
            style={{ left: `${(x(show) / W) * 100}%`, top: `${(y(p.value!) / H) * 112}px`, background: color }}
          />
        );
      })()}
      {hp && (
        <div
          className="pointer-events-none absolute -top-9 -translate-x-1/2 whitespace-nowrap rounded-pill bg-ink px-3 py-1 text-caption font-medium text-ink-inverse shadow-md"
          style={{ left: `${tipLeft}%` }}
        >
          {formatDay(hp.date)} · {hp.value != null ? words[Math.round(hp.value) - 1] : emptyDayLabel}
        </div>
      )}
      <div className="mt-2 flex justify-between text-caption text-ink-muted" aria-hidden>
        <span>{startLabel}</span>
        <span>{endLabel}</span>
      </div>
      <ul className="sr-only">
        {points.map((p, i) => (
          <li key={i}>
            {formatDay(p.date)}: {p.value != null ? words[Math.round(p.value) - 1] : emptyDayLabel}
          </li>
        ))}
      </ul>
    </div>
  );
}
