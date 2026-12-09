"use client";

import { useTranslations } from "next-intl";
import type { CheckIn, DriftSeries, Epds, MotherAlert, Score } from "./api";
import { fmtDate } from "./format";

/* ---------------------------------------------------------------------------
   Timeline model: one row per day with each signal, her personal-baseline band
   and change points. Rendered one signal at a time by <TrendChart> (trend.tsx).
   --------------------------------------------------------------------------- */

const DAY = 86_400_000;

const dayKey = (d: string | Date) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const keyToT = (k: string) => Date.parse(`${k}T00:00:00+05:30`);

export type Sig = "mood" | "sleep" | "energy" | "pitch" | "pause" | "text" | "risk";
export interface Row {
  t: number;
  key: string;
  mood: number | null;
  sleep: number | null;
  energy: number | null;
  pitch: number | null;
  pause: number | null;
  text: number | null;
  moodBand: [number, number] | null;
  sleepBand: [number, number] | null;
  energyBand: [number, number] | null;
  pitchBand: [number, number] | null;
  pauseBand: [number, number] | null;
  textBand: [number, number] | null;
  riskBand: [number, number] | null;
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
  /** where the Text (language drift) band came from */
  textSource: "model" | "client" | "none";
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
      text: null,
      moodBand: null,
      sleepBand: null,
      energyBand: null,
      pitchBand: null,
      pauseBand: null,
      textBand: null,
      riskBand: null,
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

  /* ---- text: the language-drift signal from the ML drift series (model band), else client band ---- */
  let textSource: TimelineModel["textSource"] = "none";
  for (const r of rows) {
    const d = dByKey.get(r.key);
    const v = d?.values?.language;
    if (v != null) r.text = Math.round(v * 1000) / 1000;
  }
  if (rows.some((r) => r.text != null)) {
    const hasModelBand = driftDays.some((d) => d.bandLow?.language != null && d.bandHigh?.language != null);
    if (hasModelBand) {
      textSource = "model";
      for (const r of rows) {
        const d = dByKey.get(r.key);
        const lo = d?.bandLow?.language;
        const hi = d?.bandHigh?.language;
        if (lo != null && hi != null) r.textBand = [lo, hi];
      }
      const last = [...driftDays].reverse().find((d) => d.baselineMean?.language != null);
      if (last) baseline.text = { mean: last.baselineMean.language!, lo: last.bandLow.language ?? 0, hi: last.bandHigh.language ?? 0 };
    } else {
      const b = clientBaseline(
        rows.map((r) => r.text),
        0.05,
      );
      if (b) {
        textSource = "client";
        baseline.text = b;
        const firstT = rows.find((r) => r.text != null)?.t ?? start;
        for (const r of rows) if (r.t >= firstT) r.textBand = [b.lo, b.hi];
      }
    }
  }
  /* ---- risk: her personal baseline band (first scores, mean ± 1.5 SD) ---- */
  {
    const b = clientBaseline(
      rows.map((r) => r.risk),
      0.02,
    );
    if (b) {
      const lo = Math.max(0, b.lo);
      const hi = Math.min(1, b.hi);
      baseline.risk = { mean: b.mean, lo, hi };
      const firstT = rows.find((r) => r.risk != null)?.t ?? start;
      for (const r of rows) if (r.t >= firstT) r.riskBand = [lo, hi];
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
  const changePoints: TimelineModel["changePoints"] = { mood: [], sleep: [], energy: [], pitch: [], pause: [], text: [], risk: [] };
  const sigMap: Array<[string, Sig]> = [
    ["mood", "mood"],
    ["sleep", "sleep"],
    ["energy", "energy"],
    ["voice", "pitch"],
    ["language", "text"],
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

  changePoints.risk = driftOnsets;
  return { rows, start, end, ticks, changePoints, driftOnsets, alertMarks, bandSource, textSource, baseline };
}

/** Accessible table alternative for the timeline (screen readers / "view as table"). */
export function TimelineTable({ model }: { model: TimelineModel }) {
  const t = useTranslations("clinic.timeline");
  const rows = model.rows.filter((r) => r.mood != null || r.epds != null || r.risk != null || r.text != null);
  return (
    <div className="max-h-[360px] overflow-auto rounded-[8px] ring-1 ring-border">
      <table className="w-full text-left text-[12px]">
        <thead className="sticky top-0 bg-surface-raised text-[11px] uppercase tracking-[0.06em] text-ink-subtle">
          <tr>
            {["date", "risk", "mood", "sleep", "energy", "pitch", "pause", "text", "epds"].map((h) => (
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
              <td className="px-3 py-1.5">{r.text == null ? "—" : r.text.toFixed(2)}</td>
              <td className="px-3 py-1.5">{r.epds ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
