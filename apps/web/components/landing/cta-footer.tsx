"use client";

import { ArrowUpRight, Play, Stethoscope, Baby, HandHeart } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import * as React from "react";
import { Logo } from "../brand/logo";
import { HELPLINES } from "../crisis/crisis-support";
import { OrbFallback } from "../orb/orb-fallback";
import { cn } from "../ui/cn";
import { SplitWords } from "./split";

export function CtaSection() {
  const t = useTranslations("landing.cta");
  const doors = [
    { href: "/mom", title: t("mom"), body: t("momBody"), icon: <Baby />, tone: "bg-accent-soft text-accent-soft-ink" },
    { href: "/clinic", title: t("clinic"), body: t("clinicBody"), icon: <Stethoscope />, tone: "bg-lilac-soft text-lilac-ink" },
    { href: "/asha", title: t("asha"), body: t("ashaBody"), icon: <HandHeart />, tone: "bg-sage-soft text-sage-ink" },
  ];
  return (
    <section id="start" className="container-mm py-28 sm:py-40">
      <p data-fade className="mb-6 text-footnote font-semibold uppercase tracking-[0.14em] text-accent">
        {t("kicker")}
      </p>
      <h2 data-scrub-words className="max-w-[14ch] font-display text-display-xl text-ink">
        <SplitWords text={t.raw("title") as string} mode="scrub" />
      </h2>
      <div className="mt-16 grid gap-4 lg:grid-cols-2">
        <Link
          href="/demo"
          data-cursor="Watch"
          data-fade
          className="group relative isolate flex min-h-[420px] flex-col justify-between overflow-hidden rounded-2xl bg-ink p-8 text-ink-inverse sm:p-10"
        >
          <div className="pointer-events-none absolute -right-20 -top-24 -z-10 size-[340px] sm:size-[400px] transition-transform duration-1000 ease-out group-hover:scale-110 motion-reduce:transform-none">
            {/* CSS orb: avoids a second WebGL context on the landing page */}
            <OrbFallback size={400} mood="listening" />
          </div>
          <span className="grid size-16 place-items-center rounded-full bg-[#f6f1ea] text-[#2a1b2e] transition-transform duration-500 ease-spring group-hover:scale-110 motion-reduce:transform-none">
            <Play className="size-6 translate-x-0.5 fill-current" />
          </span>
          <span>
            <span className="block font-display text-[clamp(2.25rem,1.6rem+2vw,3.5rem)] leading-[1.02]">{t("demo")}</span>
            <span className="mt-3 block max-w-xs text-subhead text-[#d9cdd6]">{t("demoBody")}</span>
          </span>
        </Link>
        <ul data-fade-stagger className="flex flex-col gap-4">
          {doors.map((d) => (
            <li key={d.href} className="flex-1">
              <Link
                href={d.href}
                className="group flex h-full min-h-[128px] items-center gap-5 rounded-2xl bg-surface p-6 ring-1 ring-border/70 transition-[transform,box-shadow,background-color] duration-500 ease-out hover:-translate-y-0.5 hover:bg-surface-raised hover:shadow-lg active:scale-[0.99] motion-reduce:transform-none sm:p-8"
              >
                <span className={cn("grid size-14 shrink-0 place-items-center rounded-pill [&_svg]:size-6", d.tone)}>{d.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-title-1 text-ink">{d.title}</span>
                  <span className="mt-1 block text-subhead text-ink-muted">{d.body}</span>
                </span>
                <ArrowUpRight
                  aria-hidden
                  className="size-6 shrink-0 text-ink-subtle transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent"
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function LandingFooter() {
  const t = useTranslations("landing.footer");
  const tc = useTranslations("common");
  const tCrisis = useTranslations("crisis");
  return (
    <footer className="relative overflow-hidden border-t border-border bg-surface">
      <div className="container-mm grid gap-12 py-16 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo className="text-[2.25rem]" />
          <p className="mt-4 max-w-sm text-subhead text-ink-muted">{tc("tagline")}</p>
        </div>
        <div className="md:col-span-4">
          <p className="text-footnote font-semibold uppercase tracking-[0.12em] text-ink-muted">{t("helplines")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={`tel:${HELPLINES.teleManas.tel}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-accent px-5 text-subhead font-semibold text-accent-ink transition-transform active:scale-[0.97]"
            >
              {tCrisis("teleManas.name")} · {HELPLINES.teleManas.display}
            </a>
            <a
              href={`tel:${HELPLINES.teleManasTollFree.tel}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-surface-raised px-5 text-subhead font-medium text-ink ring-1 ring-border tabular transition-transform active:scale-[0.97]"
            >
              {HELPLINES.teleManasTollFree.display}
            </a>
            <a
              href={`tel:${HELPLINES.emergency.tel}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-surface-raised px-5 text-subhead font-semibold text-ink ring-1 ring-border transition-transform active:scale-[0.97]"
            >
              {tCrisis("emergency.name")} · {HELPLINES.emergency.display}
            </a>
          </div>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-1 text-subhead md:col-span-3">
          {[
            { href: "/mom", l: tc("nav.forMothers") },
            { href: "/clinic", l: tc("nav.forClinicians") },
            { href: "/asha", l: tc("nav.forAsha") },
            { href: "/demo", l: tc("nav.demo") },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 w-fit items-center text-ink-muted hover:text-ink">
              {l.l}
            </Link>
          ))}
        </nav>
      </div>
      <div className="container-mm flex flex-col gap-3 border-t border-border py-8 text-footnote text-ink-muted md:flex-row md:items-start md:justify-between">
        <p className="max-w-3xl">{tc("disclaimer")}</p>
        <p className="shrink-0">{t("built")}</p>
      </div>
      <p
        aria-hidden
        className="pointer-events-none select-none whitespace-nowrap px-4 pb-2 text-center font-display text-[22vw] leading-[0.8] tracking-[-0.04em] text-ink/[0.06]"
      >
        Mind<span className="italic">Mom</span>
      </p>
    </footer>
  );
}
