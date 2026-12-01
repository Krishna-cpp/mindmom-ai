"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import {
  Area,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "../ui/cn";
import type { CheckIn, DriftSeries, Epds, MotherAlert, Score } from "./api";
import { KIND_TONE, fmtDate } from "./format";

/* ---------------------------------------------------------------------------
   Multi-signal timeline: small multiples on a shared time axis (never a dual
   axis). Each lane = one signal, its personal-baseline band (translucent
   ribbon), change-point markers (glowing dots), and a shared hover cursor.
   Palette validated for the clinic dark surface (dataviz validator, 4 slots):
   mood #338ced · sleep #00a888 · energy #9887ef · voice #e24d8b. Risk and
   EPDS stay neutral ink so they never read as a status colour.
   --------------------------------------------------------------------------- */

const DAY = 86_400_000;
const C = {
  mood: "#338ced",
  sleep: "#00a888",
  energy: "#9887ef",
  voice: "#e24d8b",
  ink: "#edeaf0",
  muted: "#8c8795",
  grid: "#2a2a33",
};

const dayKey = (d: string | Date) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const keyToT = (k: string) => Date.parse(`${k}T00:00:00+05:30`);

type Sig = "mood" | "sleep" | "energy" | "pitch" | "pause";
interface Row {
  t: number;
  key: string;
  mood: number | null;
  sleep: number | null;
  energy: number | null;
  pitch: number | null;
  pause: number | null;
  moodBand: [number, number] | null;
  sleepBand: [number, number] | null;
  energyBand: [number, number] | null;
  pitchBand: [number, number] | null;
  pauseBand: [number, number] | null;
  risk: number | null;
  ci: [number, number] | null;
  epds: number | null;
}

interface Marker {
  t: number;
  y: number;
}

export interface TimelineModel {
  rows: Row[];
  start: number;
  end: number;
  ticks: number[];
  changePoints: Record<Sig, Marker[]>;
  driftOnsets: Marker[];
  alertMarks: Array<{ t: number; kind: MotherAlert["kind"]; id: string }>;
  bandSource: "model" | "client";
  baseline: Partial<Record<Sig, { mean: number; lo: number; hi: number }>>;
}

function meanSd(xs: number[]) {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1));
  return { m, sd };
}

/** Client-side personal baseline: first 10 values → mean ± 1.5 SD (SD floor keeps the band visible). */
function clientBaseline(vals: Array<number | null>, sdFloor: number) {
  const first = vals.filter((v): v is number => v != null).slice(0, 10);
  if (first.length < 4) return null;
  const { m, sd } = meanSd(first);
  const s = Math.max(sd, sdFloor) * 1.5;
  return { mean: m, lo: m - s, hi: m + s };
}

export function buildTimeline({
  checkIns,
  epds,
  scores,
  alerts,
  drift,
}: {
  checkIns: CheckIn[];
  epds: Epds[];
  scores: Score[];
  alerts: MotherAlert[];
  drift: DriftSeries | undefined;
}): TimelineModel | null {
  const keys = [...checkIns.map((c) => dayKey(c.at)), ...epds.map((e) => dayKey(e.at)), ...scores.map((s) => dayKey(s.at))].sort();
  if (!keys.length) return null;
  const lastData = keyToT(keys.at(-1)!);
  const today = keyToT(dayKey(new Date()));
  const end = today - lastData < 7 * DAY ? Math.max(today, lastData) : lastData;
  const start = Math.max(keyToT(keys[0]!), end - 83 * DAY);

  const byKey = new Map<string, Row>();
  const rows: Row[] = [];
  for (let t = start; t <= end; t += DAY) {
    const key = dayKey(new Date(t + 6 * 3600_000));
    const r: Row = {
      t: keyToT(key),
      key,
      mood: null,
      sleep: null,
      energy: null,
      pitch: null,
      pause: null,
      moodBand: null,
      sleepBand: null,
      energyBand: null,
      pitchBand: null,
      pauseBand: null,
      risk: null,
      ci: null,
      epds: null,
    };
    rows.push(r);
    byKey.set(key, r);
  }
  for (const c of checkIns) {
    const r = byKey.get(dayKey(c.at));
    if (!r) continue;
    if (c.mood != null) r.mood = c.mood;
    if (c.sleep != null) r.sleep = c.sleep;
    if (c.energy != null) r.energy = c.energy;
    if (c.prosody?.pitchStdHz != null) r.pitch = Math.round(c.prosody.pitchStdHz * 10) / 10;
    if (c.prosody?.pauseRatio != null) r.pause = Math.round(c.prosody.pauseRatio * 1000) / 1000;
  }
  for (const e of epds) {
    const r = byKey.get(dayKey(e.at));
    if (r) r.epds = e.total;
  }
  for (const s of scores) {
    const r = byKey.get(dayKey(s.at));
    if (!r) continue;
    r.risk = s.probability;
    r.ci = [s.ciLow, s.ciHigh];
  }

  /* ---- baseline bands: model series when it matches the raw ratings, else client-side ---- */
  const baseline: TimelineModel["baseline"] = {};
  const driftDays = drift && drift.available ? drift.days : [];
  const dByKey = new Map(driftDays.map((d) => [d.date.slice(0, 10), d]));
  const modelMatches = (sig: "mood" | "sleep" | "energy") => {
    let ok = 0;
    let n = 0;
    for (const r of rows) {
      const d = dByKey.get(r.key);
      const v = d?.values?.[sig];
      if (r[sig] == null || v == null) continue;
      n += 1;
      if (Math.abs(v - (r[sig] as number)) < 0.51) ok += 1;
    }
    return n >= 5 && ok / n > 0.8;
  };
  let bandSource: TimelineModel["bandSource"] = "client";
  for (const sig of ["mood", "sleep", "energy"] as const) {
    const useModel = driftDays.length > 0 && modelMatches(sig);
    if (useModel) {
      bandSource = "model";
      for (const r of rows) {
        const d = dByKey.get(r.key);
        const lo = d?.bandLow?.[sig];
        const hi = d?.bandHigh?.[sig];
        if (lo != null && hi != null) r[`${sig}Band`] = [lo, hi];
      }
      const last = [...driftDays].reverse().find((d) => d.baselineMean?.[sig] != null);
      if (last) baseline[sig] = { mean: last.baselineMean[sig]!, lo: last.bandLow[sig] ?? 0, hi: last.bandHigh[sig] ?? 0 };
    } else {
      const b = clientBaseline(
        rows.map((r) => r[sig]),
        0.3,
      );
      if (b) {
        baseline[sig] = b;
        const firstT = rows.find((r) => r[sig] != null)?.t ?? start;
        for (const r of rows) if (r.t >= firstT) r[`${sig}Band`] = [b.lo, b.hi];
      }
    }
  }
  for (const sig of ["pitch", "pause"] as const) {
    const b = clientBaseline(
      rows.map((r) => r[sig]),
      sig === "pitch" ? 1 : 0.01,
    );
    if (b) {
      baseline[sig] = b;
      const firstT = rows.find((r) => r[sig] != null)?.t ?? start;
      for (const r of rows) if (r.t >= firstT) r[`${sig}Band`] = [b.lo, b.hi];
    }
  }

  /* ---- change points ---- */
  const nearestY = (t: number, sig: Sig): number | null => {
    let best: Row | null = null;
    for (const r of rows) {
      if (r[sig] == null) continue;
      if (!best || Math.abs(r.t - t) < Math.abs(best.t - t)) best = r;
    }
    return best ? (best[sig] as number) : null;
  };
  const changePoints: TimelineModel["changePoints"] = { mood: [], sleep: [], energy: [], pitch: [], pause: [] };
  const sigMap: Array<[string, Sig]> = [
    ["mood", "mood"],
    ["sleep", "sleep"],
    ["energy", "energy"],
    ["voice", "pitch"],
  ];
  if (driftDays.length) {
    for (const [src, sig] of sigMap) {
      let prev = 0;
      for (const d of driftDays) {
        const p = d.changePointProb?.[src] ?? 0;
        if (p > 0.5 && prev <= 0.5) {
          const t = keyToT(d.date.slice(0, 10));
          const y = nearestY(t, sig);
          if (y != null && t >= start && t <= end) changePoints[sig].push({ t, y });
        }
        prev = p;
      }
    }
  } else {
    const seen = new Set<string>();
    for (const s of scores) {
      for (const ds of s.drift?.signals ?? []) {
        const sig = sigMap.find(([src]) => src === ds.signal)?.[1];
        if (!sig || !ds.changePointAt || ds.changePointProb <= 0.5) continue;
        const id = `${sig}:${ds.changePointAt}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const t = keyToT(ds.changePointAt.slice(0, 10));
        const y = nearestY(t, sig);
        if (y != null && t >= start && t <= end) changePoints[sig].push({ t, y });
      }
    }
  }

  /* ---- drift onset on the risk lane (drifting flips to true) ---- */
  const driftOnsets: Marker[] = [];
  let was = false;
  for (const s of scores) {
    const now = !!s.drift?.drifting;
    if (now && !was) {
      const t = keyToT(dayKey(s.at));
      if (t >= start && t <= end) driftOnsets.push({ t, y: s.probability });
    }
    was = now;
  }

  const alertMarks = alerts.map((a) => ({ t: Math.min(end, Math.max(start, keyToT(dayKey(a.createdAt)))), kind: a.kind, id: a.id }));

  const ticks: number[] = [];
  for (let t = end; t >= start; t -= 7 * DAY) ticks.unshift(t);

  return { rows, start, end, ticks, changePoints, driftOnsets, alertMarks, bandSource, baseline };
}

/* ---------------------------------------------------------------------------
   Rendering
   --------------------------------------------------------------------------- */

const SYNC = "mm-timeline";
const MARGIN = { top: 6, right: 12, bottom: 2, left: 0 };

function Glow({ cx, cy, color }: { cx?: number; cy?: number; color: string }) {
  if (cx == null || cy == null) return <g />;
  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill={color} opacity={0.18} />
      <circle cx={cx} cy={cy} r={4.5} fill={color} stroke="#15151b" strokeWidth={2} />
    </g>
  );
}

export function Timeline({ model, height = 64 }: { model: TimelineModel; height?: number }) {
  const t = useTranslations("clinic.timeline");
  const [hoverT, setHoverT] = React.useState<number | null>(null);
  const hoverRow = hoverT != null ? model.rows.find((r) => r.t === hoverT) ?? null : null;
  const last = <K extends keyof Row>(k: K) => [...model.rows].reverse().find((r) => r[k] != null)?.[k] ?? null;

  const onMove = (s: unknown) => {
    const st = s as { activeLabel?: number | string; isTooltipActive?: boolean } | null;
    const v = st?.activeLabel != null ? Number(st.activeLabel) : null;
    setHoverT(v != null && Number.isFinite(v) ? v : null);
  };
  const common = {
    data: model.rows,
    syncId: SYNC,
    margin: MARGIN,
    onMouseMove: onMove,
    onMouseLeave: () => setHoverT(null),
  };
  const xAxis = (show: boolean) => (
    <XAxis
      dataKey="t"
      type="number"
      domain={[model.start, model.end]}
      ticks={model.ticks}
      tickFormatter={(v: number) => fmtDate(new Date(v))}
      hide={!show}
      axisLine={false}
      tickLine={false}
      tick={{ fill: C.muted, fontSize: 11 }}
      height={show ? 20 : 0}
      allowDataOverflow
    />
  );
  const cursor = <Tooltip content={() => null} cursor={{ stroke: "#6b6775", strokeWidth: 1, strokeDasharray: "2 3" }} isAnimationActive={false} />;
  const gid = React.useId().replace(/:/g, "");

  const lane = (
    sig: "mood" | "sleep" | "energy" | "pitch" | "pause",
    color: string,
    domain: [number | string, number | string],
    fmt: (v: number) => string,
  ) => {
    const v = hoverRow ? hoverRow[sig] : last(sig);
    const b = model.baseline[sig];
    return (
      <LaneRow
        key={sig}
        label={t(`lanes.${sig}`)}
        unit={t(`units.${sig}`)}
        color={color}
        value={v == null ? "—" : fmt(v as number)}
        sub={b ? t("baseline", { lo: fmt(b.lo), hi: fmt(b.hi) }) : t("noBaseline")}
        below={b && v != null && (v as number) < b.lo}
        above={b && v != null && (v as number) > b.hi}
      >
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart {...common}>
            <defs>
              <linearGradient id={`${gid}-${sig}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.32} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            {xAxis(false)}
            <YAxis hide domain={domain} allowDataOverflow />
            <Area
              dataKey={`${sig}Band`}
              stroke="none"
              fill={color}
              fillOpacity={0.1}
              isAnimationActive={false}
              connectNulls
              activeDot={false}
              type="monotone"
            />
            <Area
              dataKey={sig}
              type="monotone"
              stroke={color}
              strokeWidth={1.75}
              fill={`url(#${gid}-${sig})`}
              connectNulls
              dot={false}
              activeDot={{ r: 3.5, stroke: "#15151b", strokeWidth: 2, fill: color }}
              isAnimationActive={false}
              baseValue={typeof domain[0] === "number" ? domain[0] : "dataMin"}
            />
            {model.changePoints[sig].map((m) => (
              <ReferenceDot key={`${sig}-${m.t}`} x={m.t} y={m.y} r={4} ifOverflow="extendDomain" shape={(p) => <Glow cx={p.cx} cy={p.cy} color={color} />} />
            ))}
            {cursor}
          </ComposedChart>
        </ResponsiveContainer>
      </LaneRow>
    );
  };

  const riskV = hoverRow ? hoverRow.risk : last("risk");
  const ciV = hoverRow ? hoverRow.ci : (last("ci") as [number, number] | null);
  const epdsV = hoverRow ? hoverRow.epds : last("epds");

  return (
    <div className="flex flex-col" role="group" aria-label={t("aria")}>
      <div className="mb-2 flex h-5 items-center justify-between pl-[132px] pr-3 text-[11.5px] text-ink-subtle">
        <span className="font-mono tabular">{hoverRow ? fmtDate(new Date(hoverRow.t), { weekday: "short", day: "numeric", month: "short" }) : t("hoverHint")}</span>
        <span className="flex items-center gap-3">
          <Legend swatch="band">{t(model.bandSource === "model" ? "legendBandModel" : "legendBandClient")}</Legend>
          <Legend swatch="glow">{t("legendChange")}</Legend>
          <Legend swatch="alert">{t("legendAlert")}</Legend>
        </span>
      </div>

      {/* ---- risk probability (neutral ink) ---- */}
      <LaneRow
        label={t("lanes.risk")}
        unit={t("units.risk")}
        color={C.ink}
        value={riskV == null ? "—" : `${Math.round(riskV * 100)}%`}
        sub={ciV ? t("ci", { lo: Math.round(ciV[0] * 100), hi: Math.round(ciV[1] * 100) }) : t("noScore")}
        tall
      >
        <ResponsiveContainer width="100%" height={height + 28}>
          <ComposedChart {...common}>
            <defs>
              <linearGradient id={`${gid}-risk`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={C.ink} stopOpacity={0.16} />
                <stop offset="100%" stopColor={C.ink} stopOpacity={0} />
              </linearGradient>
            </defs>
            {xAxis(false)}
            <YAxis hide domain={[0, 1]} />
            {model.alertMarks.map((a) => (
              <ReferenceLine
                key={a.id}
                x={a.t}
                stroke={`var(--mm-tier-${a.kind === "hard_crisis" ? "urgent" : a.kind === "elevated" ? "elevated" : a.kind === "watch" ? "watch" : "low"})`}
                strokeOpacity={a.kind === "hard_crisis" ? 0.9 : 0.45}
                strokeWidth={a.kind === "hard_crisis" ? 1.5 : 1}
                strokeDasharray={a.kind === "hard_crisis" ? undefined : "3 3"}
                ifOverflow="hidden"
              />
            ))}
            <Area dataKey="ci" stroke="none" fill={C.ink} fillOpacity={0.08} connectNulls isAnimationActive={false} activeDot={false} type="monotone" />
            <Area
              dataKey="risk"
              type="monotone"
              stroke={C.ink}
              strokeWidth={1.75}
              fill={`url(#${gid}-risk)`}
              connectNulls
              dot={false}
              activeDot={{ r: 3.5, stroke: "#15151b", strokeWidth: 2, fill: C.ink }}
              isAnimationActive={false}
              baseValue={0}
            />
            {model.driftOnsets.map((m) => (
              <ReferenceDot key={`d-${m.t}`} x={m.t} y={m.y} r={4} shape={(p) => <Glow cx={p.cx} cy={p.cy} color="#b9a7c9" />} />
            ))}
            {cursor}
          </ComposedChart>
        </ResponsiveContainer>
      </LaneRow>

      {lane("mood", C.mood, [0.6, 5.4], (v) => v.toFixed(v % 1 ? 1 : 0))}
      {lane("sleep", C.sleep, [0.6, 5.4], (v) => v.toFixed(v % 1 ? 1 : 0))}
      {lane("energy", C.energy, [0.6, 5.4], (v) => v.toFixed(v % 1 ? 1 : 0))}
      {model.rows.some((r) => r.pitch != null) && lane("pitch", C.voice, ["dataMin - 4", "dataMax + 4"], (v) => `${v.toFixed(0)}`)}
      {model.rows.some((r) => r.pause != null) && lane("pause", C.voice, ["dataMin - 0.03", "dataMax + 0.03"], (v) => `${Math.round(v * 100)}%`)}

      {/* ---- EPDS weekly totals ---- */}
      <LaneRow
        label={t("lanes.epds")}
        unit={t("units.epds")}
        color={C.ink}
        value={epdsV == null ? (hoverRow ? "—" : "—") : `${epdsV}`}
        sub={t("cutoffs")}
        above={epdsV != null && epdsV >= 13}
        tall
      >
        <ResponsiveContainer width="100%" height={height + 40}>
          <ComposedChart {...common}>
            {xAxis(true)}
            <YAxis hide domain={[0, 30]} />
            <ReferenceLine y={10} stroke="#6b6775" strokeDasharray="2 4" label={{ value: "10", position: "insideRight", fill: C.muted, fontSize: 10 }} />
            <ReferenceLine y={13} stroke="var(--mm-tier-elevated)" strokeOpacity={0.6} strokeDasharray="4 3" label={{ value: "13", position: "insideRight", fill: C.muted, fontSize: 10 }} />
            <Line dataKey="epds" stroke="#6b6775" strokeWidth={1} connectNulls dot={false} activeDot={false} isAnimationActive={false} />
            <Scatter
              dataKey="epds"
              isAnimationActive={false}
              shape={(p: { cx?: number; cy?: number; payload?: Row }) => {
                if (p.cx == null || p.cy == null || p.payload?.epds == null) return <g />;
                const hi = p.payload.epds >= 13;
                return (
                  <g>
                    <circle cx={p.cx} cy={p.cy} r={5} fill={hi ? "var(--mm-tier-elevated)" : C.ink} stroke="#15151b" strokeWidth={2} />
                  </g>
                );
              }}
            />
            {cursor}
          </ComposedChart>
        </ResponsiveContainer>
      </LaneRow>

      <p className="mt-2 pl-[132px] text-[11.5px] text-ink-subtle">
        {model.bandSource === "model" ? t("footModel") : t("footClient")}
      </p>
    </div>
  );
}

function LaneRow({
  label,
  unit,
  color,
  value,
  sub,
  children,
  below,
  above,
  tall,
}: {
  label: string;
  unit: string;
  color: string;
  value: string;
  sub: string;
  children: React.ReactNode;
  below?: boolean | null;
  above?: boolean | null;
  tall?: boolean;
}) {
  return (
    <div className={cn("grid grid-cols-[132px_minmax(0,1fr)] items-stretch border-t border-border/60 first-of-type:border-t-0", tall && "py-0.5")}>
      <div className="flex flex-col justify-center gap-0.5 py-1.5 pr-3">
        <div className="flex items-center gap-1.5 text-[12px] text-ink-muted">
          <span aria-hidden className="h-2 w-2 rounded-[2px]" style={{ background: color }} />
          <span className="truncate">{label}</span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-[15px] font-medium text-ink tabular">{value}</span>
          <span className="truncate text-[10.5px] text-ink-subtle">{unit}</span>
          {(below || above) && (
            <span className="ml-auto rounded-[4px] bg-lilac-soft px-1 text-[10px] font-medium text-lilac-ink" title={sub}>
              {below ? "↓" : "↑"}
            </span>
          )}
        </div>
        <div className="truncate font-mono text-[10.5px] text-ink-subtle">{sub}</div>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Legend({ swatch, children }: { swatch: "band" | "glow" | "alert"; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {swatch === "band" && <span aria-hidden className="h-2 w-3.5 rounded-[2px] bg-ink/15" />}
      {swatch === "glow" && <span aria-hidden className="size-2 rounded-full bg-lilac shadow-[0_0_0_3px_color-mix(in_oklab,var(--mm-lilac)_25%,transparent)]" />}
      {swatch === "alert" && <span aria-hidden className={cn("h-3 w-[2px] rounded", KIND_TONE.hard_crisis.dot)} />}
      {children}
    </span>
  );
}

/** Accessible table alternative for the timeline (screen readers / "view as table"). */
export function TimelineTable({ model }: { model: TimelineModel }) {
  const t = useTranslations("clinic.timeline");
  const rows = model.rows.filter((r) => r.mood != null || r.epds != null || r.risk != null);
  return (
    <div className="max-h-[360px] overflow-auto rounded-[8px] ring-1 ring-border">
      <table className="w-full text-left text-[12px]">
        <thead className="sticky top-0 bg-surface-raised text-[11px] uppercase tracking-[0.06em] text-ink-subtle">
          <tr>
            {["date", "risk", "mood", "sleep", "energy", "pitch", "pause", "epds"].map((h) => (
              <th key={h} className="px-3 py-2 font-medium">
                {t(`table.${h}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono tabular">
          {rows.map((r) => (
            <tr key={r.t} className="border-t border-border/60">
              <td className="px-3 py-1.5 font-sans text-ink-muted">{fmtDate(new Date(r.t))}</td>
              <td className="px-3 py-1.5">{r.risk == null ? "—" : `${Math.round(r.risk * 100)}%`}</td>
              <td className="px-3 py-1.5">{r.mood ?? "—"}</td>
              <td className="px-3 py-1.5">{r.sleep ?? "—"}</td>
              <td className="px-3 py-1.5">{r.energy ?? "—"}</td>
              <td className="px-3 py-1.5">{r.pitch ?? "—"}</td>
              <td className="px-3 py-1.5">{r.pause == null ? "—" : `${Math.round(r.pause * 100)}%`}</td>
              <td className="px-3 py-1.5">{r.epds ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
