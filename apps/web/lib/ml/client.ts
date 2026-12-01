/**
 * Client for the Python ML service. Every call has a short timeout and a
 * graceful failure mode: if ML is down, scoring is skipped (and logged) but
 * the deterministic safety layer is unaffected.
 */
import { ScoreResponse, type DriftState } from "@mindmom/shared";

/** ML_SERVICE_URL may be a bare host (Render `fromService.host`) — default to https for those. */
const BASE = () => {
  const raw = process.env.ML_SERVICE_URL ?? "http://localhost:8000";
  return /^https?:\/\//.test(raw) ? raw.replace(/\/$/, "") : `https://${raw}`;
};

export interface ScoreRequest {
  pseudoId: string;
  asOf: string;
  checkIns: Array<{
    at: string;
    mood?: number | null;
    sleep?: number | null;
    energy?: number | null;
    text?: string | null;
    prosody?: unknown;
    wearable?: unknown;
  }>;
  epds: Array<{ at: string; items: number[] }>;
}

async function post<T>(path: string, body: unknown, timeoutMs: number, signal?: AbortSignal): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  signal?.addEventListener("abort", () => ctl.abort());
  try {
    const res = await fetch(`${BASE()}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: ctl.signal,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`ML ${path} ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export async function scoreMother(req: ScoreRequest): Promise<ScoreResponse | null> {
  try {
    return ScoreResponse.parse(await post("/score", req, 6000));
  } catch (e) {
    console.warn("[ml] score unavailable:", String(e));
    return null;
  }
}

type BySignal = Record<string, number | null>;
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
/** Shape of ML POST /drift: DriftState fields + per-day series (band = baseline ± 1 SD). */
export interface DriftSeries extends DriftState {
  pseudoId: string;
  modelVersion: string;
  days: DriftDay[];
}

export async function driftSeries(req: ScoreRequest): Promise<DriftSeries | null> {
  try {
    return await post<DriftSeries>("/drift", req, 6000);
  } catch {
    return null;
  }
}

/** Detector #2 for the safety layer. Throws on failure; the safety layer treats that as "did not fire". */
export async function classifyCrisis(text: string, signal: AbortSignal): Promise<{ crisis: boolean; detail?: unknown }> {
  const r = await post<{ crisis: boolean; probability: number; model: string }>("/safety/classify", { text }, 1800, signal);
  return { crisis: r.crisis, detail: { probability: r.probability, model: r.model } };
}
