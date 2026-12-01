"use client";

import * as React from "react";
import type { ActionType, AlertKind, RiskTier } from "@mindmom/shared";

/* ---------------------------------------------------------------------------
   Types mirroring the staff API responses (app/api/**). Kept loose where the
   server stores JSON blobs (trigger, drift) so a schema change never crashes
   the console — every read below is defensive.
   --------------------------------------------------------------------------- */

export type AlertStatus = "open" | "acknowledged" | "reviewed" | "escalated";
export type StaffRole = "clinician" | "counselor" | "admin";

export interface Trigger {
  source?: string;
  firedBy?: string[];
  matches?: string[];
  tier?: RiskTier;
  probability?: number;
  modelVersion?: string;
  explanations?: string[];
  signals?: Array<{ signal: string; z?: number; sustainedDays?: number }>;
  repeats?: Array<Trigger & { at: string }>;
}

export interface ScoreLite {
  tier: RiskTier;
  probability: number;
  ciLow: number;
  ciHigh: number;
  at: string;
}

export interface QueueAlert {
  id: string;
  kind: AlertKind;
  status: AlertStatus;
  createdAt: string;
  slaDueAt: string;
  overdue: boolean;
  trigger: Trigger | null;
  priority: number;
  lastAction: { type: ActionType; at: string } | null;
  mother: {
    id: string;
    pseudoId: string;
    name: string;
    locale: string;
    ageBand: string;
    region: string;
    weeksPostpartum: number;
  };
  latestScore: ScoreLite | null;
}

export interface Explanation {
  signal: string;
  direction: "raises" | "lowers";
  weight: number;
  text: string;
}
export interface DriftSignal {
  signal: string;
  z: number;
  cusum: number;
  changePointProb: number;
  changePointAt: string | null;
  sustainedDays: number;
}
export interface Score {
  at: string;
  probability: number;
  ciLow: number;
  ciHigh: number;
  tier: RiskTier;
  modelVersion: string;
  explanations: Explanation[] | null;
  drift: { drifting: boolean; baselineDays: number; signals: DriftSignal[] } | null;
}
export interface Prosody {
  pitchStdHz?: number | null;
  pauseRatio?: number | null;
  pitchMeanHz?: number | null;
  speechRateProxy?: number | null;
}
export interface CheckIn {
  at: string;
  mood: number | null;
  sleep: number | null;
  energy: number | null;
  mode: string;
  prosody: Prosody | null;
  wearable: { sleepHours?: number | null; hrvRmssd?: number | null; steps?: number | null } | null;
}
export interface Epds {
  at: string;
  items: number[];
  total: number;
  anxietySub: number;
  item10: number;
  translationValidated: boolean;
}
export interface MotherAction {
  id: string;
  type: ActionType;
  actorId: string;
  createdAt: string;
  payload: { note?: string | null; scheduledFor?: string | null } | null;
}
export interface MotherAlert {
  id: string;
  kind: AlertKind;
  status: AlertStatus;
  createdAt: string;
  slaDueAt: string;
  reviewedAt: string | null;
  trigger: Trigger | null;
  actions: MotherAction[];
}
export interface Consent {
  questionnaire: boolean;
  textJournal: boolean;
  voiceFeatures: boolean;
  transcripts: boolean;
  wearable: boolean;
  shareSnippets: boolean;
  research: boolean;
  trustedContact: boolean;
  version: string | null;
}
export interface MotherDetail {
  id: string;
  pseudoId: string;
  name: string | null;
  locale: string;
  deliveryDate: string;
  ageBand: string;
  region: string;
  literacyProxy: string;
  persona: string | null;
  consent: Consent;
  checkIns: CheckIn[];
  epds: Epds[];
  scores: Score[];
  alerts: MotherAlert[];
  snippets: Array<{ id: string; at: string; text: string | null }>;
}

type BySignal = Record<string, number | null | undefined>;
export interface DriftDay {
  date: string;
  day: number;
  values: BySignal;
  baselineMean: BySignal;
  bandLow: BySignal;
  bandHigh: BySignal;
  changePointProb: BySignal;
  overallChangePointProb: number | null;
}
export type DriftSeries =
  | { available: false }
  | { available: true; drifting: boolean; baselineDays: number; signals: DriftSignal[]; pseudoId: string; modelVersion: string; days: DriftDay[] };

export interface AuditEntry {
  id: string;
  at: string;
  actorId: string;
  role: string;
  action: string;
  entity: string;
  entityId: string;
  motherRef: string | null;
  meta: Record<string, unknown> | null;
  hashPrev: string;
  hash: string;
}
export interface AuditResponse {
  integrity: { ok: boolean; checked: number; brokenAt?: string };
  entries: AuditEntry[];
}

export interface RosterMother {
  id: string;
  pseudoId: string;
  name: string;
  locale: string;
  ageBand: string;
  region: string;
  literacyProxy: string;
  persona: string | null;
  weeksPostpartum: number;
  latestScore: ScoreLite | null;
  lastCheckInAt: string | null;
  activeAlerts: number;
  topAlertKind: AlertKind | null;
}

export interface Session {
  uid: string;
  role: StaffRole | "mother" | "asha";
  name?: string;
}

/* ---------------------------------------------------------------------------
   Fetching
   --------------------------------------------------------------------------- */

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public details?: unknown,
  ) {
    super(`${status} ${code}`);
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; details?: unknown };
    throw new ApiError(res.status, body.error ?? res.statusText, body.details);
  }
  return (await res.json()) as T;
}

/** Redirect to the staff login when the session is missing (403 from a staff API with no session). */
export function goToLogin() {
  if (typeof window === "undefined") return;
  const next = window.location.pathname + window.location.search;
  if (!window.location.pathname.startsWith("/clinic/login")) {
    window.location.assign(`/clinic/login?next=${encodeURIComponent(next)}`);
  }
}

export interface ApiState<T> {
  data: T | undefined;
  error: ApiError | Error | null;
  loading: boolean;
  /** true while a background refetch runs (data already shown) */
  refreshing: boolean;
  refetch: () => Promise<void>;
  mutate: (fn: (d: T | undefined) => T | undefined) => void;
}

/**
 * Minimal SWR-style hook: fetch on mount / url change, keep data during refetch,
 * redirect to /clinic/login on 401/403 unless `allowForbidden`.
 */
export function useApi<T>(url: string | null, opts: { allowForbidden?: boolean } = {}): ApiState<T> {
  const [data, setData] = React.useState<T | undefined>(undefined);
  const [error, setError] = React.useState<ApiError | Error | null>(null);
  const [loading, setLoading] = React.useState<boolean>(!!url);
  const [refreshing, setRefreshing] = React.useState(false);
  const urlRef = React.useRef(url);
  urlRef.current = url;
  const seq = React.useRef(0);
  const hasData = React.useRef(false);

  const run = React.useCallback(async () => {
    const u = urlRef.current;
    if (!u) return;
    const my = ++seq.current;
    if (hasData.current) setRefreshing(true);
    else setLoading(true);
    try {
      const d = await api<T>(u);
      if (my !== seq.current) return;
      hasData.current = true;
      setData(d);
      setError(null);
    } catch (e) {
      if (my !== seq.current) return;
      if (e instanceof ApiError && (e.status === 401 || e.status === 403) && !opts.allowForbidden) {
        // a 403 with a valid staff session means "not for your role" — the shell decides
        setError(e);
      } else {
        setError(e as Error);
      }
    } finally {
      if (my === seq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [opts.allowForbidden]);

  React.useEffect(() => {
    hasData.current = false;
    setData(undefined);
    setError(null);
    if (url) void run();
    else setLoading(false);
  }, [url, run]);

  const mutate = React.useCallback((fn: (d: T | undefined) => T | undefined) => setData((d) => fn(d)), []);
  return { data, error, loading, refreshing, refetch: run, mutate };
}

export function postAction(alertId: string, type: ActionType, extra: { note?: string; scheduledFor?: string } = {}) {
  return api<{ ok: true; actionId: string; status: AlertStatus }>(`/api/alerts/${alertId}/actions`, {
    method: "POST",
    body: JSON.stringify({ type, ...extra }),
  });
}

export function isForbidden(e: unknown) {
  return e instanceof ApiError && (e.status === 401 || e.status === 403);
}
