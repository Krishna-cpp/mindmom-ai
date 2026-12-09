import type { MotherDay } from "@/lib/services/mother";
import type { TrendPoint } from "./trend-chart";

export type Metric = "mood" | "sleep" | "energy";

export function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** A single trend point per local calendar day, with gaps for missing entries. */
export function series(days: MotherDay[], metric: Metric, span: number, end: Date): TrendPoint[] {
  const entries = new Map<string, number[]>();
  for (const day of days) {
    const value = day[metric];
    if (value == null) continue;
    const key = dayKey(new Date(day.at));
    const values = entries.get(key) ?? [];
    values.push(value);
    entries.set(key, values);
  }
  return Array.from({ length: span }, (_, index) => {
    const date = new Date(end);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - span + 1 + index);
    const values = entries.get(dayKey(date));
    const value = values ? values.reduce((sum, current) => sum + current, 0) / values.length : null;
    return { date, value };
  });
}

export function daysCheckedInThisMonth(days: MotherDay[], now: Date) {
  const distinct = new Set<string>();
  for (const { at } of days) {
    const date = new Date(at);
    if (date <= now && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()) {
      distinct.add(dayKey(date));
    }
  }
  return distinct.size;
}
