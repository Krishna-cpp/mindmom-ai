"use client";

import { Baby, Bath, Footprints, HandHeart, Leaf, MessageCircleHeart, Phone, Users } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";
import { HELPLINES } from "@/components/crisis/crisis-support";
import { GroupedList, ListRow } from "@/components/ios/list";
import { LargeTitleHeader } from "@/components/ios/large-title";
import { Reveal } from "@/components/motion/reveal";
import { OrbFallback } from "@/components/orb/orb";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useMom } from "./mom-context";
import { AppMark, HelpPill } from "./shell";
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

const TIPS = [
  { key: "t1", icon: <Users /> },
  { key: "t2", icon: <Footprints /> },
  { key: "t3", icon: <Bath /> },
  { key: "t4", icon: <Leaf /> },
] as const;

export function Weeks() {
  const t = useTranslations("dashboard");
  const tc = useTranslations("checkin");
  const { mother } = useMom();
  const [span, setSpan] = React.useState<"14" | "42">("14");
  const [today, setToday] = React.useState<Date | null>(null);
  React.useEffect(() => setToday(new Date()), []);

  const days = mother?.days ?? [];
  const n = Number(span);
  const fmt = (d: Date) => new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" }).format(d);
  const charts: { metric: Metric; color: string; words: string[]; label: string; hint: string }[] = [
    { metric: "mood", color: "var(--mm-orb-2)", label: t("mood"), hint: t("moodHint"), words: [tc("mood.veryLow"), tc("mood.low"), tc("mood.okay"), tc("mood.good"), tc("mood.great")] },
    { metric: "sleep", color: "var(--mm-lilac)", label: t("sleep"), hint: t("sleepHint"), words: [tc("sleep.s1"), tc("sleep.s2"), tc("sleep.s3"), tc("sleep.s4"), tc("sleep.s5")] },
    { metric: "energy", color: "var(--mm-sage)", label: t("energy"), hint: t("energyHint"), words: [tc("energy.e1"), tc("energy.e2"), tc("energy.e3"), tc("energy.e4"), tc("energy.e5")] },
  ];
  const obs = today ? insights(days, today) : [];
  const hasData = days.some((d) => d.mood != null || d.sleep != null || d.energy != null);

  return (
    <div className="pb-32">
      <LargeTitleHeader leading={<AppMark />} trailing={<HelpPill />} title={t("title")} subtitle={t("subtitle")} />

      {!hasData ? (
        <EmptyState
          className="pt-6"
          visual={<OrbFallback size={120} mood="calm" />}
          title={t("emptyTitle")}
          description={t("noData")}
          action={
            <Button asChild size="lg">
              <Link href="/mom/checkin">{t("emptyCta")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-4 px-4">
          {obs.length > 0 && (
            <Reveal y={10}>
              <section aria-labelledby="obs" className="rounded-2xl bg-surface-raised p-5 shadow-md ring-1 ring-border/50">
                <h2 id="obs" className="text-footnote font-semibold uppercase tracking-[0.1em] text-accent">
                  {t("insightsTitle")}
                </h2>
                <ul className="mt-3 flex flex-col gap-4">
                  {obs.map((o) => (
                    <li key={o.key} className="flex gap-3">
                      <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-pill bg-accent-soft text-accent-soft-ink">
                        <HandHeart aria-hidden className="size-4" />
                      </span>
                      <p className="font-display text-[1.35rem] leading-[1.28] text-ink">{t(`insights.${o.key}`, o.values ?? {})}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          )}

          <div className="flex items-center justify-between px-1 pt-2">
            <h2 className="text-title-3 font-semibold text-ink">{t("howItFelt")}</h2>
            <SegmentedControl
              size="sm"
              aria-label={t("rangeLabel")}
              value={span}
              onValueChange={setSpan}
              options={[
                { value: "14", label: <span className="whitespace-nowrap">{t("range14")}</span> },
                { value: "42", label: <span className="whitespace-nowrap">{t("range42")}</span> },
              ]}
            />
          </div>

          {today &&
            charts.map((c, i) => (
              <Reveal key={c.metric} y={10} delay={i * 0.05}>
                <section aria-label={c.label} className="rounded-xl bg-surface-raised px-5 pb-4 pt-5 ring-1 ring-border/50" data-testid={`chart-${c.metric}`}>
                  <div className="mb-5 flex items-baseline justify-between gap-3">
                    <h3 className="flex items-center gap-2 text-headline font-semibold text-ink">
                      <span aria-hidden className="size-2.5 rounded-full" style={{ background: c.color }} />
                      {c.label}
                    </h3>
                    <p className="text-footnote text-ink-muted">{c.hint}</p>
                  </div>
                  <TrendChart
                    points={series(days, c.metric, n, today)}
                    color={c.color}
                    words={c.words}
                    title={`${c.label} — ${span === "14" ? t("range14") : t("range42")}`}
                    startLabel={span === "14" ? t("twoWeeksAgo") : t("sixWeeksAgo")}
                    endLabel={t("today")}
                    formatDay={fmt}
                    emptyDayLabel={t("noCheckin")}
                  />
                </section>
              </Reveal>
            ))}
          <p className="px-2 text-center text-caption text-ink-muted">{t("notMedical")}</p>
        </div>
      )}

      <section className="mt-8">
        <h2 className="px-5 pb-3 text-title-3 font-semibold text-ink">{t("selfCareTitle")}</h2>
        <div className="scrollbar-none flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
          {TIPS.map((tip, i) => (
            <article
              key={tip.key}
              className="flex w-[72%] shrink-0 snap-start flex-col rounded-xl p-5"
              style={{ background: ["var(--mm-accent-soft)", "var(--mm-sage-soft)", "var(--mm-lilac-soft)", "var(--mm-honey-soft)"][i] }}
            >
              <span className="grid size-10 place-items-center rounded-pill bg-white/60 text-ink [&_svg]:size-5">{tip.icon}</span>
              <h3 className="mt-6 font-display text-title-2 leading-tight text-ink">{t(`tips.${tip.key}.title`)}</h3>
              <p className="mt-1.5 text-subhead text-ink-muted">{t(`tips.${tip.key}.body`)}</p>
            </article>
          ))}
        </div>
      </section>

      <GroupedList className="mt-8" header={t("resourcesTitle")} footer={t("resourcesFooter")}>
        <ListRow icon={<Phone />} iconTone="lilac" title={t("teleManas")} subtitle={t("teleManasDesc")} value={HELPLINES.teleManas.display} href={`tel:${HELPLINES.teleManas.tel}`} />
        <ListRow icon={<MessageCircleHeart />} iconTone="sage" title={t("saathi")} subtitle={t("saathiDesc")} href="/mom/chat" />
        <ListRow icon={<Baby />} iconTone="honey" title={t("careTeam")} subtitle={t("careTeamDesc")} />
      </GroupedList>
    </div>
  );
}
