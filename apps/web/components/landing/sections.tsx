"use client";

import { HeartHandshake, Lock, Mic, Phone, ShieldCheck, Siren, Users, Volume2, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { HELPLINES } from "../crisis/crisis-support";
import { PhoneFrame } from "../ios/phone-frame";
import { OrbFallback } from "../orb/orb-fallback";
import { cn } from "../ui/cn";
import { DriftBand } from "./drift-band";
import { SplitWords } from "./split";
import { ashaStat, landingStats, type LandingStat } from "./stats";

function Kicker({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p data-fade className={cn("mb-6 text-footnote font-semibold uppercase tracking-[0.14em] text-accent", className)}>
      {children}
    </p>
  );
}

/** Two-part serif statement; the second half is italic + accent. `scrub` lights words as you scroll. */
function Statement({
  a,
  b,
  className,
  scrub = true,
}: {
  a: string;
  b: string;
  className?: string;
  scrub?: boolean;
}) {
  return (
    <h2 data-scrub-words={scrub ? "" : undefined} className={cn("font-display text-display-lg text-ink", className, "leading-[1.02] tracking-[-0.025em]")}>
      <SplitWords text={a} mode={scrub ? "scrub" : "none"} /> <SplitWords text={`<em>${b}</em>`} mode={scrub ? "scrub" : "none"} />
    </h2>
  );
}

/* ------------------------------------------------------------------ 01 */
export function ProblemSection() {
  const t = useTranslations("landing.problem");
  const points = t.raw("points") as string[];
  return (
    <section id="problem" className="container-mm relative py-28 sm:py-40">
      <Kicker>{t("kicker")}</Kicker>
      <Statement a={t("title")} b={t("titleEm")} className="max-w-[18ch]" />
      <div className="mt-14 grid gap-10 md:mt-20 md:grid-cols-12">
        <p data-fade className="text-[1.125rem] leading-relaxed text-ink-muted md:col-span-5 md:text-[1.25rem]">
          {t("body")}
        </p>
        <ol data-fade-stagger className="grid gap-px overflow-hidden rounded-xl bg-border md:col-span-6 md:col-start-7">
          {points.map((p, i) => (
            <li key={p} className="flex items-baseline gap-5 bg-bg px-1 py-5 sm:py-6">
              <span className="w-8 shrink-0 font-display text-title-2 italic text-accent tabular">0{i + 1}</span>
              <span className="text-headline text-ink">{p}</span>
            </li>
          ))}
        </ol>
      </div>
      {landingStats.length > 0 && (
        <div className="mt-24">
          <h3 data-fade className="mb-8 text-footnote font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {t("statsTitle")}
          </h3>
          <dl data-fade-stagger className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {landingStats.map((s, i) => (
              <StatItem key={s.label} stat={s} n={i + 1} />
            ))}
          </dl>
          <ol className="mt-10 flex flex-col gap-1 border-t border-border pt-5 text-caption text-ink-muted">
            {landingStats.map((s, i) => (
              <li key={s.source.url} id={`src-${i + 1}`}>
                <sup className="mr-1 tabular">{i + 1}</sup>
                {s.footnote ? `${s.footnote} ` : ""}
                <a href={s.source.url} target="_blank" rel="noreferrer" className="underline decoration-border-strong underline-offset-2 hover:text-ink">
                  {s.source.title}
                  {s.source.year ? `, ${s.source.year}` : ""}
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

export function StatItem({ stat: s, n, light }: { stat: LandingStat; n?: number; light?: boolean }) {
  return (
    <div className={cn("border-t pt-6", light ? "border-white/15" : "border-ink/15")}>
      <dt className="sr-only">{s.label}</dt>
      <dd aria-hidden className="font-display text-[clamp(3.5rem,2.4rem+4vw,6rem)] leading-[0.95] tracking-[-0.03em] tabular">
        {s.display ?? (
          <>
            {s.prefix}
            <span data-count={s.value} data-decimals={s.decimals ?? 0}>
              {s.value.toFixed(s.decimals ?? 0)}
            </span>
            <span className="italic text-accent">{s.suffix}</span>
          </>
        )}
      </dd>
      <dd className={cn("mt-4 max-w-[28ch] text-subhead", light ? "text-[#d9cdd6]" : "text-ink-muted")}>
        {s.label}
        {n ? (
          <a href={`#src-${n}`} className="ml-0.5 align-super text-caption text-accent" aria-label={`Source ${n}`}>
            {n}
          </a>
        ) : (
          <a href={s.source.url} target="_blank" rel="noreferrer" className="mt-2 block text-caption underline underline-offset-2">
            {s.source.title}
            {s.source.year ? `, ${s.source.year}` : ""}
          </a>
        )}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ 02 */
export function BetweenSection() {
  const t = useTranslations("landing.between");
  return (
    <section id="between" className="relative overflow-hidden bg-surface py-28 sm:py-40">
      <div className="container-mm grid items-center gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Kicker>{t("kicker")}</Kicker>
          <Statement a={t("title")} b={t("titleEm")} className="text-[clamp(2.25rem,1.4rem+2.6vw,4rem)]" />
          <p data-fade className="mt-8 max-w-[32rem] text-[1.125rem] leading-relaxed text-ink-muted">
            {t("body")}
          </p>
        </div>
        <div data-fade className="rounded-2xl bg-bg p-5 shadow-md ring-1 ring-border/70 sm:p-10 lg:col-span-7">
          <DriftBand
            labels={{
              band: t("bandLabel"),
              line: t("lineLabel"),
              visit: t("visit"),
              nudge: t("nudge"),
              loop: t("loop"),
              caption: t("caption"),
            }}
          />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 03 */
export function PrivacySection() {
  const t = useTranslations("landing.privacy");
  const chips = t.raw("chips") as string[];
  return (
    <section id="privacy" className="relative isolate overflow-hidden bg-ink py-28 text-ink-inverse sm:py-40">
      <div
        aria-hidden
        className="absolute -right-40 -top-40 -z-10 size-[620px] rounded-full opacity-35 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--mm-orb-2), transparent 65%)" }}
      />
      <div className="container-mm">
        <p data-fade className="mb-6 text-footnote font-semibold uppercase tracking-[0.14em] text-[#f2b59b]">
          {t("kicker")}
        </p>
        <h2 className="max-w-[16ch] font-display text-display-xl">
          <span data-fade className="block">
            {t("title")}
          </span>
          <span data-fade className="block italic text-[#f2b59b]">
            {t("titleEm")}
          </span>
        </h2>
        <p data-fade className="mt-8 max-w-[38rem] text-[1.125rem] leading-relaxed text-[#d9cdd6]">
          {t("body")}
        </p>

        <div data-flow className="mt-16 grid items-stretch gap-4 md:mt-24 md:grid-cols-[1fr_auto_1fr]">
          <div data-fade className="rounded-2xl bg-white/[0.06] p-6 ring-1 ring-white/10 sm:p-8">
            <p className="flex items-center gap-2 text-footnote font-semibold uppercase tracking-[0.12em] text-[#d9cdd6]">
              <Mic aria-hidden className="size-4" /> {t("phone")}
            </p>
            <div aria-hidden className="mt-8 flex h-28 items-center gap-[5px]">
              {Array.from({ length: 34 }, (_, i) => (
                <span
                  key={i}
                  className="w-full origin-center rounded-pill bg-[#f2b59b] motion-reduce:animate-none"
                  style={{
                    height: `${Math.round(30 + Math.abs(Math.sin(i * 1.7)) * 70)}%`,
                    animationName: "mm-wave",
                    animationDuration: `${(110 + (i % 5) * 17) * 10}ms`,
                    animationDelay: `${(i % 7) * -130}ms`,
                    animationIterationCount: "infinite",
                    animationTimingFunction: "var(--mm-ease-breath)",
                    opacity: Math.round((0.45 + Math.abs(Math.cos(i)) * 0.55) * 100) / 100,
                  }}
                />
              ))}
            </div>
            <p className="mt-8 flex items-center gap-2 text-subhead text-[#d9cdd6]">
              <Lock aria-hidden className="size-4 text-[#f2b59b]" /> {t("onDevice")}
            </p>
          </div>
          <div aria-hidden className="flex items-center justify-center py-2 md:px-2">
            <span className="grid size-14 place-items-center rounded-full bg-[#f2b59b] text-[#2a1b2e] shadow-lg">
              <ShieldCheck className="size-6" />
            </span>
          </div>
          <div className="rounded-2xl bg-white/[0.06] p-6 ring-1 ring-white/10 sm:p-8">
            <p className="flex items-center gap-2 text-footnote font-semibold uppercase tracking-[0.12em] text-[#d9cdd6]">
              <Users aria-hidden className="size-4" /> {t("cloud")}
            </p>
            <ul className="mt-6 flex flex-col gap-2.5">
              {chips.map((c, i) => (
                <li
                  key={c}
                  data-flow-chip
                  className="flex items-center justify-between gap-4 rounded-pill bg-white/[0.08] py-2.5 pl-4 pr-2.5 text-subhead"
                >
                  <span>{c}</span>
                  <span aria-hidden className="relative h-1.5 w-20 overflow-hidden rounded-pill bg-white/10">
                    <span className="absolute inset-y-0 left-0 rounded-pill bg-[#a9bfa2]" style={{ width: `${35 + ((i * 23) % 55)}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p data-fade className="mt-10 max-w-[44rem] text-subhead text-[#d9cdd6]">
          {t("consent")}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 04 */
export function SafetySection() {
  const t = useTranslations("landing.safety");
  const tc = useTranslations("crisis");
  const items = t.raw("items") as { title: string; body: string }[];
  const icons = [<Phone key="p" />, <HeartHandshake key="h" />, <ShieldCheck key="s" />];
  return (
    <section id="safety" className="container-mm relative grid items-center gap-16 py-28 sm:py-40 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <Kicker>{t("kicker")}</Kicker>
        <Statement a={t("title")} b={t("titleEm")} className="text-[clamp(2.25rem,1.4rem+2.6vw,4.25rem)]" />
        <p data-fade className="mt-8 max-w-[34rem] text-[1.125rem] leading-relaxed text-ink-muted">
          {t("body")}
        </p>
        <ul data-fade-stagger className="mt-12 flex flex-col gap-6">
          {items.map((it, i) => (
            <li key={it.title} className="flex gap-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-pill bg-accent-soft text-accent-soft-ink [&_svg]:size-5">
                {icons[i]}
              </span>
              <span>
                <span className="block text-headline font-semibold text-ink">{it.title}</span>
                <span className="mt-1 block text-subhead text-ink-muted">{it.body}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div data-fade className="flex justify-center lg:col-span-6">
        <div className="relative">
          <div
            aria-hidden
            className="absolute inset-[-10%] -z-10 rounded-full opacity-60 blur-3xl"
            style={{ background: "radial-gradient(circle, var(--mm-orb-1), transparent 65%)" }}
          />
          <div>
            <PhoneFrame time="2:14" scale={0.78}>
              <div className="flex min-h-full flex-col px-5 pb-10">
                <div className="mx-auto mt-6 size-28">
                  <OrbFallback size={112} />
                </div>
                <h3 className="mt-6 text-center font-display text-[2rem] leading-tight">{tc("title")}</h3>
                <p className="mt-3 text-center text-subhead text-ink-muted">{tc("body")}</p>
                <div className="mt-7 flex flex-col gap-3">
                  <div className="flex items-center gap-4 rounded-lg bg-accent p-4 text-accent-ink">
                    <span className="grid size-11 place-items-center rounded-pill bg-white/15">
                      <Phone className="size-5" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-headline font-semibold">{tc("teleManas.name")}</span>
                      <span className="block text-footnote opacity-85">{tc("teleManas.desc")}</span>
                    </span>
                    <span className="rounded-pill bg-white/90 px-3 py-1.5 text-footnote font-semibold text-[#2a1b2e]">{HELPLINES.teleManas.display}</span>
                  </div>
                  <div className="flex items-center gap-4 rounded-lg bg-surface-sunken p-4">
                    <span className="grid size-11 place-items-center rounded-pill bg-surface-raised text-accent">
                      <Siren className="size-5" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-headline font-semibold">{tc("emergency.name")}</span>
                      <span className="block text-footnote text-ink-muted">{tc("emergency.desc")}</span>
                    </span>
                    <span className="rounded-pill bg-ink px-3 py-1.5 text-footnote font-semibold text-ink-inverse">{HELPLINES.emergency.display}</span>
                  </div>
                  <div className="mt-1 rounded-lg bg-lilac-soft p-4 text-center text-subhead font-medium text-lilac-ink">
                    {tc("careTeam")}
                  </div>
                </div>
              </div>
            </PhoneFrame>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 06 */
export function AshaSection() {
  const t = useTranslations("landing.asha");
  const features = t.raw("features") as { title: string; body: string }[];
  const icons = [<WifiOff key="w" />, <Users key="u" />, <Volume2 key="v" />];
  const tones = ["bg-sage-soft text-sage-ink", "bg-lilac-soft text-lilac-ink", "bg-accent-soft text-accent-soft-ink"];
  return (
    <section id="asha" className="container-mm relative py-28 sm:py-40">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Kicker>{t("kicker")}</Kicker>
          <Statement a={t("title")} b={t("titleEm")} className="text-[clamp(2.25rem,1.4rem+2.8vw,4.5rem)]" />
        </div>
        <div className="self-end lg:col-span-4 lg:col-start-9">
          <p data-fade className="text-[1.125rem] leading-relaxed text-ink-muted">
            {t("body")}
          </p>
          <dl data-fade className="mt-8">
            <StatItem stat={ashaStat} />
          </dl>
        </div>
      </div>
      <ul data-fade-stagger className="mt-16 grid gap-4 md:grid-cols-3">
        {features.map((f, i) => (
          <li key={f.title} className="group relative overflow-hidden rounded-2xl bg-surface p-7 ring-1 ring-border/70 sm:p-8">
            <span className={cn("grid size-14 place-items-center rounded-pill [&_svg]:size-6", tones[i])}>{icons[i]}</span>
            <h3 className="mt-16 font-display text-title-1 text-ink">{f.title}</h3>
            <p className="mt-2 text-subhead text-ink-muted">{f.body}</p>
            <span aria-hidden className="absolute right-6 top-6 font-display text-title-2 italic text-ink-subtle">
              0{i + 1}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
