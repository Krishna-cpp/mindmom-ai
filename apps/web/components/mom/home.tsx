"use client";

import { ChevronRight, HeartHandshake, Waves } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";
import { DisplayTitle, GlassCard, MonoLabel } from "@/components/cinematic/glass";
import { LavenderWorld } from "@/components/cinematic/world";
import { Button } from "@/components/ui/button";
import { useMom } from "./mom-context";
import { SyncIndicator } from "./shell";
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
    <div className="px-4 py-5 sm:px-0">
      <div aria-hidden className="pointer-events-none fixed inset-0"><LavenderWorld variant="dawn" /></div>
      <div className="relative space-y-3">
        <GlassCard as="header" className="!py-5">
          <MonoLabel className="block min-h-[3.2em] text-ink-muted">
            {dateLabel}
            {week > 0 && <> · {t("week", { week })}</>}
          </MonoLabel>
          <DisplayTitle size="lg" className="mt-3" lead={t.rich(greetingKey, { name, br: () => <br />, em: (c) => <em className="normal-case text-accent">{c}</em> })} />
          <div className="mt-3 empty:hidden"><SyncIndicator /></div>
        </GlassCard>

        {/* (a) Today's check-in */}
        <GlassCard as="section" aria-labelledby="today-checkin" className="flex min-h-[22rem] flex-col justify-center !py-5 sm:min-h-[19rem]">
          <MonoLabel className="text-ink-muted">{primaryEpds ? t("epdsTitle") : t("todayCheckin")}</MonoLabel>
          <h2 id="today-checkin" className="mt-2 font-display text-[1.75rem] leading-[1.2] text-ink">
            {primaryEpds ? t("epdsBody") : doneToday ? t("doneTitle") : t(`prompts.${prompt}`)}
          </h2>
          {primaryEpds ? (
            <Button asChild size="xl" block className="mt-4">
              <Link href="/mom/epds" data-testid="home-epds">
                {t("epdsTitle")}
              </Link>
            </Button>
          ) : (
            <Button asChild size="xl" block variant={doneToday ? "outline" : "primary"} className="mt-4">
              <Link href="/mom/checkin" data-testid="home-checkin">
                {doneToday ? t("checkinAgain") : t("checkinCta")}
              </Link>
            </Button>
          )}
          {!doneToday && <p className="mt-3 text-center text-callout text-ink-muted">{t("takesAMinute")}</p>}
          {doneToday && !due && <p className="mt-3 text-center text-callout text-ink-muted">{t("doneToday")}</p>}
          {!doneToday && due && (
            <p className="mt-1 text-center text-callout">
              <Link href="/mom/epds" data-testid="home-epds" className="tap inline-flex items-center text-ink underline decoration-border-strong underline-offset-4">
                {t("epdsReady")}
              </Link>
            </p>
          )}
        </GlassCard>

        <nav className="space-y-3">
          {/* (b) Your week */}
          <Row href="/mom/insights" icon={<Waves />} title={t("weeksTitle")} body={t("weeksBody")} />
          {/* (c) Get help now: always visible */}
          <Row href={helpHref} external testId="home-help" icon={<HeartHandshake className="text-accent" />} title={t("getHelp")} body={t("getHelpBody")} />
        </nav>

        <footer className="mm-glass rounded-md px-3 py-2 text-center text-footnote text-ink-muted">{t("disclaimer")}</footer>
      </div>
    </div>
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
    "mm-glass flex min-h-[72px] items-center gap-4 rounded-[var(--mm-radius-xl)] px-5 py-3 motion-safe:transition-opacity active:opacity-80";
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
    <Link href={href} data-testid={testId} className={cls}>
      {inner}
    </Link>
  );
}
