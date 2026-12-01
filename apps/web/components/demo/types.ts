import type { ProsodyFeatures, RiskTier, ScoreResponse, WearableFeatures } from "@mindmom/shared";

/** Shapes returned by GET /api/demo (persona export from services/ml). */
export interface DemoCheckIn {
  at?: string;
  mode?: "text" | "voice" | "asha";
  mood?: number | null;
  sleep?: number | null;
  energy?: number | null;
  text?: string | null;
  prosody?: ProsodyFeatures | null;
  wearable?: WearableFeatures | null;
}

export interface DemoEpds {
  at?: string;
  items: number[];
  total?: number;
  item10?: number;
}

export interface DemoDriftDay {
  values?: Record<string, number | null>;
  baselineMean?: Record<string, number | null>;
  bandLow?: Record<string, number | null>;
  bandHigh?: Record<string, number | null>;
  changePointProb?: Record<string, number | null>;
}

export interface DemoDay {
  day: number;
  date?: string;
  checkIn?: DemoCheckIn | null;
  epds?: DemoEpds | number[] | null;
  score?: ScoreResponse | null;
  drift?: DemoDriftDay | null;
}

export interface DemoPersona {
  id: string;
  name: string;
  locale: "en" | "hi" | "kn";
  totalDays: number;
  motherId: string | null;
  days: DemoDay[];
}

export interface DemoEvent {
  day: number;
  kind: string;
  detail?: unknown;
}

/** metrics.json is large and loosely typed. Every accessor below tolerates missing fields. */
export type Metrics = Record<string, unknown> | null;
export type Fairness = Record<string, unknown> | null;

export interface DemoPayload {
  personas: DemoPersona[];
  cohortSize: number;
  metrics: Metrics;
  fairness: Fairness;
}

export const TIER_RANK: Record<RiskTier, number> = { low: 0, watch: 1, elevated: 2, urgent: 3 };

export function epdsItems(e: DemoDay["epds"]): number[] | null {
  if (!e) return null;
  return Array.isArray(e) ? e : e.items;
}
export function epdsTotal(e: DemoDay["epds"]): number | null {
  const items = epdsItems(e);
  return items ? items.reduce((a, b) => a + b, 0) : null;
}

/** Story milestones derived from the persona's own day data (not hard-coded). */
export interface Milestones {
  firstWatch: number | null;
  firstElevated: number | null;
  firstEpds13: number | null;
  crisisDay: number | null;
  epdsDays: { day: number; total: number; item10: number }[];
  leadDays: number | null;
  driftStart: number | null;
}

export function milestones(p: DemoPersona): Milestones {
  const days = [...p.days].sort((a, b) => a.day - b.day);
  const firstTier = (rank: number) => days.find((d) => d.score && TIER_RANK[d.score.tier] >= rank)?.day ?? null;
  const epdsDays = days
    .filter((d) => epdsItems(d.epds))
    .map((d) => {
      const items = epdsItems(d.epds)!;
      return { day: d.day, total: items.reduce((a, b) => a + b, 0), item10: items[9] ?? 0 };
    });
  const firstEpds13 = epdsDays.find((e) => e.total >= 13)?.day ?? null;
  const crisisDay = epdsDays.find((e) => e.item10 > 0)?.day ?? null;
  const firstElevated = firstTier(2);
  const driftStart = days.find((d) => d.score?.drift.drifting)?.day ?? null;
  return {
    firstWatch: firstTier(1),
    firstElevated,
    firstEpds13,
    crisisDay,
    epdsDays,
    driftStart,
    leadDays: firstElevated != null && firstEpds13 != null && firstEpds13 > firstElevated ? firstEpds13 - firstElevated : null,
  };
}

/** Safe nested getter for the loosely typed metrics JSON. */
export function pick<T = unknown>(obj: unknown, path: string): T | undefined {
  let cur: unknown = obj;
  for (const k of path.split(".")) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur as T | undefined;
}

export const fmtPct = (v: unknown, digits = 0) => (typeof v === "number" ? `${(v * 100).toFixed(digits)}%` : "–");
export const fmtNum = (v: unknown, digits = 3) => (typeof v === "number" ? v.toFixed(digits) : "–");
