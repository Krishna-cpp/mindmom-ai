"use client";

import { ArrowRight, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Orb } from "../orb/orb";
import { Button } from "../ui/button";
import { LocaleSwitcher } from "../i18n/locale-switcher";
import { SplitWords } from "./split";

export function Hero() {
  const t = useTranslations("landing.hero");
  return (
    <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-28 sm:pt-32">
      {/* ambient wash */}
      <div
        aria-hidden
        className="absolute inset-0 -z-20"
        style={{
          background:
            "radial-gradient(60% 50% at 78% 30%, color-mix(in oklab, var(--mm-orb-1) 45%, transparent) 0%, transparent 70%), radial-gradient(50% 40% at 10% 90%, color-mix(in oklab, var(--mm-lilac) 30%, transparent) 0%, transparent 70%)",
        }}
      />

      {/* orb + orbiting proof points */}
      <div
        data-hero-orb
        className="pointer-events-none absolute left-1/2 top-[96px] -z-10 w-[min(80vw,340px)] -translate-x-1/2 md:left-auto md:right-[4vw] md:top-[14vh] md:w-[min(44vw,640px)] md:translate-x-0"
      >
        <div className="relative aspect-square w-full">
          <Orb />
          <div aria-hidden className="absolute inset-[-6%] hidden animate-[mm-orbit_80s_linear_infinite] md:block motion-reduce:animate-none">
            {[
              { label: t("orbitLanguages"), pos: "left-[6%] top-[14%]" },
              { label: t("orbitPrivacy"), pos: "right-[2%] top-[46%]" },
              { label: t("orbitHuman"), pos: "left-[18%] bottom-[6%]" },
            ].map((c) => (
              <span key={c.label} className={`absolute ${c.pos}`}>
                <span className="inline-block animate-[mm-counter-orbit_80s_linear_infinite] motion-reduce:animate-none">
                  <span className="inline-flex items-center gap-2 rounded-pill bg-surface-raised/75 px-3.5 py-2 text-footnote font-medium text-ink shadow-md ring-1 ring-white/60 backdrop-blur-md">
                    <span className="size-1.5 rounded-full bg-accent" />
                    {c.label}
                  </span>
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="container-mm relative flex flex-1 flex-col justify-end pb-10 pt-[min(78vw,330px)] md:justify-center md:pb-24 md:pt-0">
        <p
          className="mm-fade-up mb-6 inline-flex w-fit items-center gap-2.5 rounded-pill bg-surface-raised/60 px-3.5 py-1.5 text-footnote font-medium text-ink-muted ring-1 ring-border backdrop-blur-sm"
          style={{ ["--d" as string]: "0.1s" }}
        >
          <span className="size-1.5 rounded-full bg-accent [animation:mm-pulse-dot_2.4s_ease-out_infinite]" />
          {t("eyebrow")}
        </p>
        <h1 className="max-w-[13.5ch] font-display text-display-xl text-ink md:max-w-[12ch]">
          <SplitWords text={t.raw("title") as string} />
        </h1>
        <p
          className="mm-fade-up mt-7 max-w-[34rem] text-[1.0625rem] leading-relaxed text-ink-muted sm:text-[1.1875rem]"
          style={{ ["--d" as string]: "0.75s" }}
        >
          {t("body")}
        </p>
        <div className="mm-fade-up mt-9 flex flex-wrap items-center gap-3" style={{ ["--d" as string]: "0.9s" }}>
          <Button asChild size="xl">
            <Link href="/demo" data-cursor="Watch">
              <Play aria-hidden className="fill-current" />
              {t("ctaPrimary")}
            </Link>
          </Button>
          <Button asChild size="xl" variant="ghost">
            <Link href="/mom">
              {t("ctaSecondary")}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        <LocaleSwitcher className="mm-fade-up mt-8 sm:hidden" />
      </div>

      <div className="container-mm hidden items-center justify-between pb-8 text-footnote text-ink-muted md:flex">
        <span className="inline-flex items-center gap-3">
          <span className="relative h-9 w-px overflow-hidden bg-border">
            <span className="absolute inset-x-0 top-0 h-1/2 animate-[mm-fade-up_1.6s_ease-in-out_infinite] bg-ink" />
          </span>
          {t("scroll")}
        </span>
        <span className="tabular">Code Red ’26 · PS-10</span>
      </div>
    </section>
  );
}
