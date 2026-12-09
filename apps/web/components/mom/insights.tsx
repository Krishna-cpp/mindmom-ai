"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { listAppointments, type AppointmentItem } from "@/lib/services/support";
import { DisplayTitle, GlassCard, GlassPanel, MonoLabel } from "@/components/cinematic/glass";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { MotherView } from "@/lib/services/mother";
import { DawnBackdrop } from "./dawn-backdrop";
import { ScreeningHistory } from "./screening-history";
import { TrendChart } from "./trend-chart";
import { daysCheckedInThisMonth, series, type Metric } from "./trend-data";

const METRICS = ["mood", "sleep", "energy"] as const;

export function Insights({ mother }: { mother: MotherView }) {
  const t = useTranslations("mom.trends");
  const td = useTranslations("dashboard");
  const tc = useTranslations("checkin");
  const format = useFormatter();
  const [metric, setMetric] = useState<Metric>("mood");
  const [appts, setAppts] = useState<AppointmentItem[]>([]);
  useEffect(() => void listAppointments().then(setAppts).catch(() => setAppts([])), []);
  const now = new Date();
  const words = {
    mood: [tc("mood.veryLow"), tc("mood.low"), tc("mood.okay"), tc("mood.good"), tc("mood.great")],
    sleep: [tc("sleep.s1"), tc("sleep.s2"), tc("sleep.s3"), tc("sleep.s4"), tc("sleep.s5")],
    energy: [tc("energy.e1"), tc("energy.e2"), tc("energy.e3"), tc("energy.e4"), tc("energy.e5")],
  };
  const latest = mother.days.findLast((day) => day[metric] != null);
  const recent = series(mother.days, metric, 14, now);
  const points = recent.some(({ value }) => value != null) || !latest
    ? recent
    : series(mother.days, metric, 42, new Date(latest.at));
  const dateLabel = (date: Date) => format.dateTime(date, { month: "short", day: "numeric" });

  return (
    <main className="relative px-4 py-5 sm:px-0">
      <DawnBackdrop />
      <div className="relative">
        <GlassPanel className="!p-4 sm:!p-6">
          <DisplayTitle size="lg" lead={t("title")} />
          <p className="mt-2 text-callout text-ink-muted">{td("subtitle")}</p>
          <SegmentedControl block className="mt-4" value={metric} onValueChange={setMetric} aria-label={td("howItFelt")}
            options={METRICS.map((value) => ({ value, label: td(value) }))} />
          <div className="mt-4" data-testid={`chart-${metric}`}>
            {latest ? (
              <TrendChart key={metric} points={points} color="var(--mm-accent)" words={words[metric]} title={td(metric)}
                startLabel={dateLabel(points[0]!.date)} endLabel={dateLabel(points.at(-1)!.date)} formatDay={dateLabel}
                emptyDayLabel={t("noEntry")} keyboardHint={t("chartKeys")} />
            ) : (
              <>
                <p className="text-sm text-ink-muted">{td("noData")}</p>
                <Button asChild variant="outline" className="mt-3"><Link href="/mom/checkin">{td("emptyCta")}</Link></Button>
              </>
            )}
          </div>
        </GlassPanel>
        <GlassCard as="section" className="mt-3 !p-4 sm:!p-6">
          <MonoLabel as="h2">{t("monthTitle")}</MonoLabel>
          <p className="mt-2 font-display text-2xl">{t("monthCount", { count: daysCheckedInThisMonth(mother.days, now) })}</p>
        </GlassCard>
        <ScreeningHistory lastEpdsAt={mother.lastEpdsAt} />
        <GlassCard as="section" className="mt-3 !p-4 sm:!p-6">
          <MonoLabel as="h2">{t("appointments")}</MonoLabel>
          {appts.length === 0 ? (
            <p className="mt-2 font-medium">{t("noAppointments")}</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {appts.map((a) => (
                <li key={a.id} className="font-medium">
                  <time dateTime={a.at}>{format.dateTime(new Date(a.at), { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</time>
                  <span className="text-ink-muted"> · {a.kind === "call" ? t("appointmentCall") : t("appointmentVisit")}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-1 text-sm text-ink-muted">{t("appointmentSource")}</p>
        </GlassCard>
      </div>
    </main>
  );
}
