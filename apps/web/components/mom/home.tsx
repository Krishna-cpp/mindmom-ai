"use client";

import { ArrowRight, CalendarHeart, HeartHandshake, MessageCircleHeart, Moon, Sparkles } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";
import { LargeTitleHeader } from "@/components/ios/large-title";
import { Reveal } from "@/components/motion/reveal";
import { Orb } from "@/components/orb/orb";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { useMom } from "./mom-context";
import { AppMark, HelpPill, SyncIndicator } from "./shell";
import { isSameLocalDay, KEYS, read, weeksSince } from "./store";

const PROMPTS = ["p1", "p2", "p3", "p4", "p5", "p6", "p7"] as const;
const TIPS = ["t1", "t2", "t3", "t4"] as const;

export function epdsDue(lastServer: string | null): boolean {
  const local = read<string | null>(KEYS.lastEpds, null);
  const times = [lastServer, local].filter(Boolean).map((s) => new Date(s!).getTime());
  if (!times.length) return true;
  return Date.now() - Math.max(...times) >= 7 * 86_400_000;
}

export function Home() {
  const t = useTranslations("mom.home");
  const { mother } = useMom();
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
  const tip = TIPS[dayIdx % TIPS.length]!;
  const dateLabel = now ? new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(now) : "";

  return (
    <div className="pb-32">
      <LargeTitleHeader
        leading={<AppMark />}
        trailing={<HelpPill />}
        title={
          <span className="block">
            {t.rich(greetingKey, { name, br: () => <br />, em: (c) => <em className="text-accent">{c}</em> })}
          </span>
        }
        subtitle={
          <span>
            {dateLabel}
            {week > 0 && <> · {t("week", { week })}</>}
          </span>
        }
      />

      <div className="flex flex-col gap-4 px-4">
        <div className="px-1 empty:hidden">
          <SyncIndicator />
        </div>

        {/* Hero: today's check-in */}
        <Reveal y={12}>
          <section
            aria-labelledby="today-checkin"
            className="relative overflow-hidden rounded-2xl bg-surface-raised p-6 shadow-md ring-1 ring-border/50"
          >
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-[radial-gradient(circle,var(--mm-accent-soft),transparent_70%)] opacity-80" />
            <div className="relative flex items-start gap-4">
              <div className="flex-1">
                <p className="text-footnote font-semibold uppercase tracking-[0.1em] text-accent">{t("todayCheckin")}</p>
                <h2 id="today-checkin" className="mt-2 font-display text-[1.9rem] leading-[1.1] text-ink">
                  {doneToday ? t("doneTitle") : t(`prompts.${prompt}`)}
                </h2>
              </div>
              <div className="-mr-2 -mt-1 size-28 shrink-0">
                <Orb mood={doneToday ? "success" : "calm"} />
              </div>
            </div>
            <p className="relative mt-3 text-subhead text-ink-muted">{doneToday ? t("doneToday") : t("takesAMinute")}</p>
            <Button
              asChild
              size="xl"
              block
              variant={doneToday ? "secondary" : "primary"}
              className="relative mt-5"
            >
              <Link href="/mom/checkin" data-testid="home-checkin">
                {doneToday ? t("checkinAgain") : t("checkinCta")}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </section>
        </Reveal>

        {/* Weekly EPDS when due */}
        {due && (
          <Reveal y={12} delay={0.05}>
            <Link
              href="/mom/epds"
              data-testid="home-epds"
              className="group flex items-center gap-4 rounded-xl bg-lilac-soft p-5 text-lilac-ink transition-transform duration-200 ease-spring active:scale-[0.985]"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-pill bg-white/55">
                <CalendarHeart aria-hidden className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-headline font-semibold">{t("epdsTitle")}</span>
                <span className="block text-subhead opacity-85">{t("epdsBody")}</span>
              </span>
              <ArrowRight aria-hidden className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Reveal y={12} delay={0.08}>
            <Tile
              href="/mom/chat"
              tone="sage"
              icon={<MessageCircleHeart />}
              title={t("saathiTitle")}
              body={t("saathiBody")}
            />
          </Reveal>
          <Reveal y={12} delay={0.1}>
            <Tile href="/mom/weeks" tone="honey" icon={<Moon />} title={t("weeksTitle")} body={t("weeksBody")} />
          </Reveal>
        </div>

        {/* A small kindness */}
        <Reveal y={12} delay={0.12}>
          <section className="rounded-xl bg-surface p-5 ring-1 ring-border/70">
            <p className="flex items-center gap-2 text-footnote font-semibold uppercase tracking-[0.1em] text-ink-muted">
              <Sparkles aria-hidden className="size-4 text-accent" /> {t("tipEyebrow")}
            </p>
            <h3 className="mt-2 font-display text-title-2 text-ink">{t(`tips.${tip}.title`)}</h3>
            <p className="mt-1.5 text-subhead text-ink-muted">{t(`tips.${tip}.body`)}</p>
          </section>
        </Reveal>

        {/* Support, always gentle */}
        <Reveal y={12} delay={0.14}>
          <section className="flex items-center gap-4 rounded-xl bg-ink p-5 text-ink-inverse">
            <span className="grid size-11 shrink-0 place-items-center rounded-pill bg-white/10">
              <HeartHandshake aria-hidden className="size-5" />
            </span>
            <div className="flex-1">
              <p className="text-headline font-semibold">{t("supportCard")}</p>
              <p className="text-footnote opacity-75">{t("supportBody")}</p>
            </div>
          </section>
        </Reveal>
        <p className="px-2 pb-2 text-center text-caption text-ink-muted">{t("disclaimer")}</p>
      </div>
    </div>
  );
}

function Tile({
  href,
  tone,
  icon,
  title,
  body,
}: {
  href: string;
  tone: "sage" | "honey";
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex h-full min-h-36 flex-col justify-between rounded-xl p-4 transition-transform duration-200 ease-spring active:scale-[0.97] motion-reduce:active:scale-100",
        tone === "sage" ? "bg-sage-soft text-sage-ink" : "bg-honey-soft text-honey-ink",
      )}
    >
      <span className="grid size-10 place-items-center rounded-pill bg-white/55 [&_svg]:size-5">{icon}</span>
      <span>
        <span className="block text-headline font-semibold leading-tight">{title}</span>
        <span className="mt-0.5 block text-footnote opacity-85">{body}</span>
      </span>
    </Link>
  );
}
