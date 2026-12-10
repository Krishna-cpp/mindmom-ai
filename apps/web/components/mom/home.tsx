"use client";

import { ChevronRight, HeartHandshake, Waves } from "lucide-react";
import { Magnetic } from "@/components/cinematic/fx";
import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";
import { DisplayTitle, GlassCard, MonoLabel } from "@/components/cinematic/glass";
import { Button } from "@/components/ui/button";
import { useMom } from "./mom-context";
import { SyncIndicator } from "./shell";
import { series } from "./trend-data";
import { isSameLocalDay, KEYS, read, weeksSince } from "./store";

const PROMPTS = ["p1", "p2", "p3", "p4", "p5", "p6", "p7"] as const;

export function epdsDue(lastServer: string | null): boolean {
  const local = read<string | null>(KEYS.lastEpds, null);
  const times = [lastServer, local].filter(Boolean).map((s) => new Date(s!).getTime());
  if (!times.length) return true;
  return Date.now() - Math.max(...times) >= 7 * 86_400_000;
}

export function Home() {
  const t = useTranslations("mom.home");
  const tc = useTranslations("companion");
  const td = useTranslations("dashboard");
  const tw = useTranslations("mom.wellness");
  const { mother, motherId } = useMom();
  const [now, setNow] = React.useState<Date | null>(null);
  const [localCheckin, setLocalCheckin] = React.useState<string | null>(null);
  const [due, setDue] = React.useState(false);

  React.useEffect(() => {
    setNow(new Date());
    setLocalCheckin(read<string | null>(KEYS.lastCheckin, null));
  }, []);
  React.useEffect(() => {
    if (mother) setDue(epdsDue(mother.lastEpdsAt));
  }, [mother]);

  const name = mother?.name ?? "";
  const hour = now?.getHours() ?? 9;
  const greetingKey = hour < 12 ? "greetingMorning" : hour < 17 ? "greetingAfternoon" : "greetingEvening";
  const week = mother ? weeksSince(mother.deliveryDate) : 0;
  const latestMood = mother?.days.findLast(day => day.mood != null);
  const recentMood = mother && latestMood ? series(mother.days, "mood", 7, new Date(latestMood.at)) : [];
  const lastDay = mother?.days.at(-1)?.at ?? null;
  const doneToday =
    !!now && [lastDay, localCheckin].some((s) => s && isSameLocalDay(new Date(s), now));
  const dayIdx = now ? Math.floor(now.getTime() / 86_400_000) : 0;
  const prompt = PROMPTS[dayIdx % PROMPTS.length]!;
  const dateLabel = now ? new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(now) : "";

  const helpHref = `/crisis?from=button${motherId ? `&m=${encodeURIComponent(motherId)}` : ""}`;
  // One primary action: today's check-in; once done, the weekly reflection if it is due.
  const primaryEpds = doneToday && due;

  return (
    <main className="px-4 py-5 sm:px-0 lg:px-6 lg:py-8">
      {/* phone: one column. desktop: greeting across the top, check-in left, companion + paths right. */}
      <div className="relative space-y-3 lg:grid lg:grid-cols-[1.4fr_1fr] lg:gap-6 lg:space-y-0">
        <GlassCard as="header" className="mm-rise [--i:0] !py-5 lg:col-span-2 lg:!px-10 lg:!py-9">
          <MonoLabel className="block min-h-[3.2em] text-ink-muted lg:min-h-0">
            {dateLabel}
            {week > 0 && <> · {t("week", { week })}</>}
          </MonoLabel>
          <DisplayTitle size="lg" className="mt-3" lead={t.rich(greetingKey, { name, br: () => <br />, em: (c) => <em className="normal-case text-accent">{c}</em> })} />
          <div className="mt-3 empty:hidden"><SyncIndicator /></div>
        </GlassCard>

        {/* (a) Today's check-in */}
        <GlassCard as="section" aria-labelledby="today-checkin" className="mm-rise [--i:1] flex min-h-[22rem] flex-col justify-center !py-5 sm:min-h-[19rem] lg:min-h-[20rem] lg:!px-10">
          <MonoLabel className="text-ink-muted">{primaryEpds ? t("epdsTitle") : t("todayCheckin")}</MonoLabel>
          <h2 id="today-checkin" className="mt-2 font-display text-[1.75rem] leading-[1.2] text-ink lg:text-[2.4rem]">
            {primaryEpds ? t("epdsBody") : doneToday ? t("doneTitle") : t(`prompts.${prompt}`)}
          </h2>
          <div className="lg:max-w-md">
            {primaryEpds ? (
              <Magnetic strength={0.12} className="!block mt-4 lg:mt-8">
                <Button asChild size="xl" block>
                  <Link href="/mom/epds" data-testid="home-epds">
                    {t("epdsTitle")}
                  </Link>
                </Button>
              </Magnetic>
            ) : (
              <Magnetic strength={0.12} className="!block mt-4 lg:mt-8">
                <Button asChild size="xl" block variant={doneToday ? "outline" : "primary"}>
                  <Link href="/mom/checkin" data-testid="home-checkin">
                    {doneToday ? t("checkinAgain") : t("checkinCta")}
                  </Link>
                </Button>
              </Magnetic>
            )}
            {!doneToday && <p className="mt-3 text-center text-callout text-ink-muted lg:text-left">{t("takesAMinute")}</p>}
            {doneToday && !due && <p className="mt-3 text-center text-callout text-ink-muted lg:text-left">{t("doneToday")}</p>}
            {!doneToday && due && (
              <p className="mt-1 text-center text-callout lg:text-left">
                <Link href="/mom/epds" data-testid="home-epds" className="tap inline-flex items-center text-ink underline decoration-border-strong underline-offset-4">
                  {t("epdsReady")}
                </Link>
              </p>
            )}
          </div>
        </GlassCard>

        <div className="space-y-3">
          {/* companion tile: desktop only (the dock already links it on phones) */}
          <Link
            href="/mom/companion"
            className="mm-rise [--i:2] relative hidden min-h-[11rem] items-center gap-5 overflow-hidden rounded-[var(--mm-radius-xl)] bg-[var(--mm-accent)] px-6 py-5 text-white motion-safe:transition-opacity hover:opacity-95 lg:flex"
          >
            <div aria-hidden className="tender-form tender-form-static w-28 shrink-0" />
            <span>
              <span className="block font-display text-3xl uppercase leading-none">{tc("title")}</span>
              <span className="mt-2 block text-callout text-white/80">{t("saathiBody")}</span>
            </span>
            <ChevronRight aria-hidden className="ml-auto size-5 shrink-0 text-white/70" />
          </Link>
          <nav className="space-y-3">
            {/* (b) Your week */}
            <div className="lg:hidden"><Row href="/mom/insights" icon={<Waves />} title={t("weeksTitle")} body={t("weeksBody")} /></div>
            {/* (c) Get help now: always visible */}
            <Row href={helpHref} external testId="home-help" icon={<HeartHandshake className="text-accent" />} title={t("getHelp")} body={t("getHelpBody")} />
          </nav>
          <footer className="mm-glass rounded-md px-3 py-2 text-center text-footnote text-ink-muted">{t("disclaimer")}</footer>
        </div>
        <Link href="/mom/insights" className="mm-glass hidden rounded-[var(--mm-radius-xl)] px-8 py-6 lg:flex lg:items-center lg:gap-8">
          <div className="min-w-0 flex-1">
            <h2 className="text-headline font-semibold">{t("weeksTitle")}</h2>
            <p className="mt-1 text-callout text-ink-muted">{recentMood.length ? td("mood") : td("noData")}</p>
          </div>
          {recentMood.length > 0 && (
            <div className="flex h-12 items-end gap-1.5" aria-hidden>
              {recentMood.map(({ date, value }) => (
                <span key={date.toISOString()} className={value == null ? "w-3 rounded-full bg-surface-sunken" : "w-3 rounded-full bg-accent"} style={{ height: value == null ? 3 : value * 8 }} />
              ))}
            </div>
          )}
          <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-subtle" />
        </Link>
        <Link href="/mom/wellness" className="mm-glass hidden rounded-[var(--mm-radius-xl)] px-8 py-6 lg:flex lg:items-center lg:gap-5">
          <div className="flex-1">
            <h2 className="text-headline font-semibold">{tw("title")}</h2>
            <p className="mt-1 text-callout text-ink-muted">{(tw.raw("topics.selfCare.tips") as string[])[dayIdx % 3]}</p>
          </div>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-subtle" />
        </Link>
      </div>
    </main>
  );
}

function Row({
  href,
  icon,
  title,
  body,
  external,
  testId,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  body: string;
  external?: boolean;
  testId?: string;
}) {
  const cls =
    "mm-glass flex min-h-[72px] items-center gap-4 rounded-[var(--mm-radius-xl)] px-5 py-3 active:opacity-80";
  const inner = (
    <>
      <span aria-hidden className="text-ink-muted [&_svg]:size-6">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-headline text-ink">{title}</span>
        <span className="block text-callout text-ink-muted">{body}</span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-subtle" />
    </>
  );
  // /crisis is a static offline page: plain <a> so it loads even if the client router is unhealthy.
  return external ? (
    <a href={href} data-testid={testId} className={cls}>
      {inner}
    </a>
  ) : (
    <Link href={href} data-testid={testId} className={`${cls} motion-safe:transition-opacity`}>
      {inner}
    </Link>
  );
}
