/**
 * On-device wearable import (stretch feature). Parses a CSV export and computes
 * per-day features locally; only the WearableFeatures numbers are uploaded.
 * Accepted headers (case-insensitive, flexible): date, sleep_hours|sleep, sleep_efficiency|efficiency,
 * resting_hr|rhr, hrv|hrv_rmssd|rmssd, steps.
 */
import type { WearableFeatures } from "@mindmom/shared";

const ALIASES: Record<keyof WearableFeatures | "date", string[]> = {
  date: ["date", "day", "timestamp"],
  sleepHours: ["sleep_hours", "sleep", "sleephours", "total_sleep_hours"],
  sleepEfficiency: ["sleep_efficiency", "efficiency", "sleepefficiency"],
  restingHr: ["resting_hr", "rhr", "restinghr", "resting_heart_rate"],
  hrvRmssd: ["hrv", "hrv_rmssd", "rmssd"],
  steps: ["steps", "step_count"],
};

export interface WearableDay extends WearableFeatures {
  date: string;
}

const num = (s: string | undefined) => {
  if (s === undefined || s.trim() === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

export function parseWearableCsv(csv: string): WearableDay[] {
  const lines = csv.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines[0]!.split(",").map((h) => h.trim().toLowerCase());
  const col = (k: keyof typeof ALIASES) => header.findIndex((h) => ALIASES[k].includes(h));
  const idx = { date: col("date"), sleepHours: col("sleepHours"), sleepEfficiency: col("sleepEfficiency"), restingHr: col("restingHr"), hrvRmssd: col("hrvRmssd"), steps: col("steps") };
  if (idx.date < 0) throw new Error("CSV needs a date column");
  return lines.slice(1).map((line) => {
    const c = line.split(",");
    let eff = idx.sleepEfficiency >= 0 ? num(c[idx.sleepEfficiency]) : null;
    if (eff !== null && eff > 1) eff = eff / 100; // accept percentages
    return {
      date: c[idx.date]!.trim(),
      sleepHours: idx.sleepHours >= 0 ? num(c[idx.sleepHours]) : null,
      sleepEfficiency: eff === null ? null : Math.max(0, Math.min(1, eff)),
      restingHr: idx.restingHr >= 0 ? num(c[idx.restingHr]) : null,
      hrvRmssd: idx.hrvRmssd >= 0 ? num(c[idx.hrvRmssd]) : null,
      steps: idx.steps >= 0 ? num(c[idx.steps]) : null,
    };
  });
}

export const SAMPLE_WEARABLE_CSV = `date,sleep_hours,sleep_efficiency,resting_hr,hrv_rmssd,steps
2026-11-24,6.1,0.82,68,41,4200
2026-11-25,5.4,0.78,70,38,3900
2026-11-26,4.8,0.74,72,35,3100
2026-11-27,5.9,0.80,69,40,4500
2026-11-28,4.2,0.70,74,31,2600
2026-11-29,4.5,0.71,73,33,2900
2026-11-30,3.9,0.68,75,29,2200`;
