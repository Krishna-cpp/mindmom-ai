"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";
import { LargeTitleHeader } from "@/components/ios/large-title";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useMom } from "./mom-context";
import { BackHome, HelpPill } from "./shell";
import type { MotherDay } from "./store";
import { TrendChart, type TrendPoint } from "./trend-chart";

type Metric = "mood" | "sleep" | "energy";

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** One value per local day (mean of that day's check-ins), oldest → today, with nulls for gaps. */
export function series(days: MotherDay[], metric: Metric, span: number, today = new Date()): TrendPoint[] {
  const by = new Map<string, number[]>();
  for (const d of days) {
    const v = d[metric];
    if (typeof v !== "number") continue;
    const k = dayKey(new Date(d.at));
    by.set(k, [...(by.get(k) ?? []), v]);
  }
  const out: TrendPoint[] = [];
  for (let i = span - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - i);
    const vals = by.get(dayKey(date));
    out.push({ date, value: vals ? vals.reduce((a, b) => a + b, 0) / vals.length : null });
  }
  return out;
}

const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

/** Simple, kind observations from her own taps. Never a score; at most two. */
export function insights(days: MotherDay[], today = new Date()): { key: string; values?: Record<string, number> }[] {
  const out: { key: string; values?: Record<string, number> }[] = [];
  const s = series(days, "sleep", 14, today).map((p) => p.value);
  const m = series(days, "mood", 14, today).map((p) => p.value);
  const e = series(days, "energy", 14, today).map((p) => p.value);
  const last = (xs: (number | null)[]) => xs.slice(7);
  const prev = (xs: (number | null)[]) => xs.slice(0, 7);
  const shortNights = last(s).filter((v) => v != null && v <= 2).length;
  if (shortNights >= 3) out.push({ key: "sleepShort", values: { count: shortNights } });
  const mL = avg(last(m));
  const mP = avg(prev(m));
  if (mL != null && mL <= 2.4) out.push({ key: "moodLow" });
  else if (mL != null && mP != null && mL - mP >= 0.5) out.push({ key: "moodUp" });
  const eL = avg(last(e));
  if (out.length < 2 && eL != null && eL <= 2.3) out.push({ key: "energyLow" });
  const sL = avg(last(s));
  const sP = avg(prev(s));
  if (out.length < 2 && sL != null && sP != null && sL - sP >= 0.6) out.push({ key: "sleepBetter" });
  if (!out.length && last(m).some((v) => v != null)) out.push({ key: "steady" });
  return out.slice(0, 2);
}

export function Weeks() {
  const t = useTranslations("dashboard");
  const tc = useTranslations("checkin");
  const { mother } = useMom();
  const [metric, setMetric] = React.useState<Metric>("mood");
  const [today, setToday] = React.useState<Date | null>(null);
  React.useEffect(() => setToday(new Date()), []);

  const days = mother?.days ?? [];
  const fmt = (d: Date) => new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" }).format(d);
  const words: Record<Metric, string[]> = {
    mood: [tc("mood.veryLow"), tc("mood.low"), tc("mood.okay"), tc("mood.good"), tc("mood.great")],
    sleep: [tc("sleep.s1"), tc("sleep.s2"), tc("sleep.s3"), tc("sleep.s4"), tc("sleep.s5")],
    energy: [tc("energy.e1"), tc("energy.e2"), tc("energy.e3"), tc("energy.e4"), tc("energy.e5")],
  };
  const label: Record<Metric, string> = { mood: t("mood"), sleep: t("sleep"), energy: t("energy") };
  const obs = today ? insights(days, today) : [];
  const hasData = days.some((d) => d.mood != null || d.sleep != null || d.energy != null);
  // Two weeks by default; widen to six when the last two weeks are empty, so the chart is never blank.
  // If nothing falls in the last six weeks either, end the chart at her latest check-in instead of today.
  const empty = (xs: TrendPoint[] | null) => !xs || xs.every((p) => p.value == null);
  const recent = today ? series(days, metric, 14, today) : null;
  const span = empty(recent) ? 42 : 14;
  const wide = today && span === 42 ? series(days, metric, 42, today) : null;
  const lastAt = days.at(-1)?.at;
  const pts = !today ? null : span === 14 ? recent : !empty(wide) || !lastAt ? wide : series(days, metric, 42, new Date(lastAt));

  return (
    <div className="pb-16">
      <LargeTitleHeader leading={<BackHome />} trailing={<HelpPill compact />} title={t("title")} subtitle={t("subtitle")} />

      {!hasData ? (
        <EmptyState
          className="pt-10"
          title={t("emptyTitle")}
          description={t("noData")}
          action={
            <Button asChild size="lg">
              <Link href="/mom/checkin">{t("emptyCta")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="px-5 pt-6">
          <SegmentedControl
            block
            size="lg"
            aria-label={t("howItFelt")}
            value={metric}
            onValueChange={(v) => setMetric(v as Metric)}
            options={(["mood", "sleep", "energy"] as const).map((m) => ({ value: m, label: label[m] }))}
          />
          {today && pts && (
            <section aria-label={label[metric]} className="mt-10" data-testid={`chart-${metric}`}>
              <TrendChart
                key={metric}
                points={pts}
                color="var(--mm-accent)"
                words={words[metric]}
                title={`${label[metric]} · ${span === 14 ? t("range14") : t("range42")}`}
                startLabel={span === 14 ? t("twoWeeksAgo") : t("sixWeeksAgo")}
                endLabel={span === 42 && empty(wide) && pts?.length ? fmt(pts.at(-1)!.date) : t("today")}
                formatDay={fmt}
                emptyDayLabel={t("noCheckin")}
              />
            </section>
          )}
          {obs.length > 0 && (
            <ul aria-label={t("insightsTitle")} className="mt-12 space-y-4">
              {obs.map((o) => (
                <li key={o.key} className="font-display text-[1.375rem] leading-[1.35] text-ink">
                  {t(`insights.${o.key}`, o.values ?? {})}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-12 text-footnote text-ink-subtle">{t("notMedical")}</p>
        </div>
      )}
    </div>
  );
}
