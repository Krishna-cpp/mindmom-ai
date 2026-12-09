"use client";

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
 * TrendChart — a plain single-series line chart of her own 1–5 self-reports.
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
  keyboardHint,
  area = false,
}: {
  points: TrendPoint[];
  color: string;
  words: string[]; // 5 words for 1..5
  title: string;
  startLabel: string;
  endLabel: string;
  formatDay: (d: Date) => string;
  emptyDayLabel: string;
  keyboardHint: string;
  area?: boolean;
}) {
  const [hover, setHover] = React.useState<number | null>(null);
  const hintId = React.useId();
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
  const lastPoint = points.findLastIndex((p) => p.value != null);

  return (
    <div className="relative">
      <span id={hintId} className="sr-only">{keyboardHint}</span>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-28 w-full overflow-visible rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        preserveAspectRatio="none"
        role="img"
        aria-label={title}
        aria-describedby={hintId}
        tabIndex={0}
        onFocus={() => setHover(lastPoint >= 0 ? lastPoint : 0)}
        onBlur={() => setHover(null)}
        onKeyDown={(event) => {
          const delta = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
          if (!delta) return;
          event.preventDefault();
          setHover((index) => Math.max(0, Math.min(n - 1, (index ?? 0) + delta)));
        }}
      >
        {/* one recessive midline ("okay") — no numbers */}
        <line x1="0" x2={W} y1={y(3)} y2={y(3)} stroke="var(--mm-border)" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />
        {runs.map((run, ri) => {
          const first = run[0]!;
          const last = run.at(-1)!;
          const line = smooth(run);
          return (
            <React.Fragment key={ri}>
              {area && run.length > 1 && <path d={`${line} L${last[0]},${H} H${first[0]} Z`} fill={color} opacity={0.16} />}
              {run.length === 1 ? (
                <circle cx={first[0]} cy={first[1]} r={3} fill={color} />
              ) : (
                <path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              )}
            </React.Fragment>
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
          onPointerLeave={(event) => { if (event.pointerType === "mouse") setHover(null); }}
        />
      </svg>
      {/* end dot rendered in HTML so it stays round under preserveAspectRatio=none */}
      {(() => {
        const show = hover != null ? (hp?.value != null ? hover : -1) : lastPoint;
        if (show < 0) return null;
        const p = points[show]!;
        return (
          <span
            aria-hidden
            className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface-raised"
            style={{ left: `${(x(show) / W) * 100}%`, top: `${(y(p.value!) / H) * 112}px`, background: color }}
          />
        );
      })()}
      <div className="mt-2 flex justify-between text-caption text-ink-muted" aria-hidden>
        <span>{startLabel}</span>
        <span>{endLabel}</span>
      </div>
      <p role="status" className="mt-2 min-h-5 text-center text-caption font-medium text-ink">
        {hp && <>{formatDay(hp.date)} · {hp.value != null ? words[Math.round(hp.value) - 1] : emptyDayLabel}</>}
      </p>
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
