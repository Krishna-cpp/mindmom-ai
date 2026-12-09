/**
 * Landing: full-bleed lake photograph hero (next/image, priority) with the companion's ribbon orb floating on the
 * right, then editorial sections alternating plum #21152F / ivory #F8F4FA. The particle canvas mounts only after the
 * first interaction (components/cinematic/scene/scene.tsx); the CSS orb still is the look until then.
 * Sections: hero · why (cited stats only) · meet · companion preview (scripted, labelled) · how · roles (gallery arc)
 * · privacy & safety · get started · footer (helplines + disclaimer).
 */
import { ArrowRight, ArrowUpRight, Baby, HandHeart, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { HELPLINES } from "../crisis/helplines";
import { LocaleSwitcher } from "../i18n/locale-switcher";
import { DisplayTitle, MonoLabel } from "../cinematic/glass";
import { HeroPhoto } from "../cinematic/backdrops";
import { Scene } from "../cinematic/scene/scene";
import { OrbStill } from "../cinematic/world";
import { GalleryArc } from "../cinematic/gallery-arc";
import { RevealObserver } from "../cinematic/reveal-observer";
import { landingStats } from "./stats";

const IVORY = "relative bg-[#F8F4FA] px-[var(--mm-gutter)] py-32 text-[#21152F] sm:py-40";
const PLUM = "relative bg-[#21152F] px-[var(--mm-gutter)] py-32 text-white sm:py-40";
const PRIMARY_ON_DARK =
  "inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-medium text-[#21152F] transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const SECONDARY_ON_DARK =
  "inline-flex min-h-12 items-center gap-2 rounded-full border border-white/60 px-6 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export async function CinematicLanding() {
  const t = await getTranslations("cine");
  const stats = [landingStats[0]!, landingStats[2]!];
  const roleIcons = [<Baby key="m" className="size-6" />, <Stethoscope key="c" className="size-6" />, <HandHeart key="a" className="size-6" />, <UserRound key="f" className="size-6" />, <ShieldCheck key="ad" className="size-6" />];
  const roles = (t.raw("roles.cards") as Array<{ t: string; b: string }>).map((c, i) => ({ title: c.t, body: c.b, icon: roleIcons[i] }));
  const steps = t.raw("how.steps") as Array<{ t: string; b: string }>;
  const lines = t.raw("companion.lines") as string[];
  const points = t.raw("privacy.points") as string[];

  return (
    <div data-theme="mother" className="relative isolate bg-[#F8F4FA] text-[var(--mm-ink)]">
      <RevealObserver />

      <header className="absolute inset-x-0 top-0 z-40 flex items-center justify-between px-[var(--mm-gutter)] pb-6 pt-3">
        <Link href="/" className="font-display text-2xl tracking-[-0.01em] text-white">MindMom</Link>
        <nav aria-label="Sections" className="hidden items-center gap-8 sm:flex">
          {(["why", "how", "privacy"] as const).map((k) => (
            <a key={k} href={`#${k}`} className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/90 hover:text-white">{t(`nav.${k}`)}</a>
          ))}
        </nav>
        <Link href="/signin" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/90 px-5 text-sm font-medium text-[#21152F] hover:bg-white">
          {t("nav.start")} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </header>

      {/* HERO: full-bleed lake photograph, the companion's ribbon orb floating over the water on the right */}
      <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden px-[var(--mm-gutter)] pb-16 pt-28 text-white sm:pb-20">
        <HeroPhoto />
        <div aria-hidden className="pointer-events-none absolute right-[2%] top-[12%] -z-[5] hidden aspect-square h-[min(76vh,56vw)] md:block">
          {/* soft, transparent dark glow only: the lake shows through */}
          <div className="absolute inset-[-10%] rounded-full bg-[radial-gradient(circle,#0b061659_0%,#0b061633_40%,#0b061600_68%)]" />
          <Scene mode="orb" orbState="idle" className="absolute inset-0" still={<OrbStill className="block h-full w-full" sizes="(min-width: 1024px) 56vw, 90vw" />} />
        </div>
        <div className="max-w-[760px]">
          <MonoLabel as="p" className="text-white/90">{t("hero.label")}</MonoLabel>
          <DisplayTitle lead={t("hero.titleLead")} em={t("hero.titleEm")} className="mt-4 text-white" />
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/95">{t("hero.body")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signin" className={PRIMARY_ON_DARK}>{t("hero.start")} <ArrowRight className="size-4" aria-hidden /></Link>
            <Link href="/demo" className={SECONDARY_ON_DARK}>{t("hero.demo")} <ArrowUpRight className="size-4" aria-hidden /></Link>
          </div>
          <MonoLabel as="p" className="mt-6 text-white/80">{t("hero.note")}</MonoLabel>
        </div>
      </section>

      {/* editorial sections: ivory / plum, alternating */}
      <section id="why" className={IVORY}>
        <div className="mm-reveal mx-auto max-w-[1100px]">
          <MonoLabel as="p" className="text-[#5b3f8c]">{t("why.label")}</MonoLabel>
          <DisplayTitle as="h2" size="lg" lead={t("why.titleLead")} em={t("why.titleEm")} className="mt-4" />
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[var(--mm-ink-muted)]">{t("why.body")}</p>
          <div className="mt-14 grid gap-10 sm:grid-cols-2">
            {stats.map((s) => (
              <figure key={s.label} className="border-t border-[#21152f26] pt-6">
                <blockquote className="font-display text-3xl leading-tight">{s.label}</blockquote>
                <figcaption className="mt-3 text-sm text-[var(--mm-ink-muted)]">
                  {t("why.source")}: <a className="underline underline-offset-2" href={s.source.url} target="_blank" rel="noreferrer">{s.source.title}{s.source.year ? `, ${s.source.year}` : ""}</a>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className={PLUM}>
        <div className="mm-reveal mx-auto grid max-w-[1100px] gap-10 sm:grid-cols-[1fr_1.1fr] sm:items-end">
          <div>
            <MonoLabel as="p" className="text-[#c9b2ff]">{t("meet.label")}</MonoLabel>
            <DisplayTitle as="h2" size="lg" lead={t("meet.titleLead")} em={t("meet.titleEm")} className="mt-4 text-white" />
          </div>
          <p className="text-lg leading-relaxed text-white/85">{t("meet.body")}</p>
        </div>
      </section>

      <section className={IVORY}>
        <div className="mm-reveal mx-auto max-w-[760px]">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <MonoLabel as="p" className="text-[#5b3f8c]">{t("companion.label")}</MonoLabel>
            <MonoLabel as="p" className="rounded-full bg-[var(--mm-accent-soft)] px-3 py-1 text-[var(--mm-accent-soft-ink)]">{t("companion.preview")}</MonoLabel>
          </div>
          <h2 className="mt-4 font-display text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight">{t("companion.title")}</h2>
          <ol className="mt-10 flex flex-col gap-3">
            {lines.map((line, i) => (
              <li key={i} className={`mm-reveal max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${i % 2 ? "self-start bg-[#ece3f6] text-[#2b1d40]" : "self-end bg-[#21152F] text-white"}`}>
                {line}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="how" className={PLUM}>
        <div className="mx-auto max-w-[1100px]">
          <div className="mm-reveal">
            <MonoLabel as="p" className="text-[#c9b2ff]">{t("how.label")}</MonoLabel>
            <DisplayTitle as="h2" size="lg" lead={t("how.titleLead")} em={t("how.titleEm")} className="mt-3 text-white" />
          </div>
          <ol className="mt-14 grid gap-10 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.t} className="mm-reveal border-t border-white/20 pt-6">
                <MonoLabel className="text-[#c9b2ff]">0{i + 1}</MonoLabel>
                <h3 className="mt-3 font-display text-2xl uppercase leading-none text-white">{s.t}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-white/80">{s.b}</p>
              </li>
            ))}
          </ol>
          <MonoLabel as="p" className="mt-10 text-white/70">{t("how.note")}</MonoLabel>
        </div>
      </section>

      <section className="relative bg-[#07040b] pb-28 pt-28" data-theme="clinic">
        <div className="mx-auto max-w-[1200px] px-[var(--mm-gutter)] text-center">
          <MonoLabel as="p" className="mm-reveal text-[#c9b2ff]">{t("roles.label")}</MonoLabel>
          <DisplayTitle as="h2" size="lg" lead={t("roles.titleLead")} em={t("roles.titleEm")} className="mm-reveal mt-3 text-white" />
        </div>
        <GalleryArc items={roles} className="mt-6" />
      </section>

      <section id="privacy" className={IVORY}>
        <div className="mm-reveal mx-auto max-w-[1100px]">
          <MonoLabel as="p" className="text-[#5b3f8c]">{t("privacy.label")}</MonoLabel>
          <DisplayTitle as="h2" size="lg" lead={t("privacy.titleLead")} em={t("privacy.titleEm")} className="mt-4" />
          <ul className="mt-14 grid gap-10 sm:grid-cols-3">
            {points.map((p) => (
              <li key={p} className="border-t border-[#21152f26] pt-6 text-[16px] leading-relaxed">{p}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${PLUM} flex min-h-[60svh] items-center`}>
        <div className="mm-reveal mx-auto max-w-[900px] text-center">
          <MonoLabel as="p" className="text-white/70">{t("start.label")}</MonoLabel>
          <DisplayTitle as="h2" lead={t("start.titleLead")} em={t("start.titleEm")} className="mt-4 text-white" />
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/signin" className={PRIMARY_ON_DARK}>{t("start.start")} <ArrowRight className="size-4" aria-hidden /></Link>
            <Link href="/demo" className={SECONDARY_ON_DARK}>{t("start.demo")} <ArrowUpRight className="size-4" aria-hidden /></Link>
          </div>
        </div>
      </section>

      <footer className="relative border-t border-[#21152f1a] bg-[#F8F4FA] px-[var(--mm-gutter)] py-12">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-lg">
            <p className="font-display text-2xl">MindMom</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--mm-ink-muted)]">{t("footer.disclaimer")}</p>
            <MonoLabel as="p" className="mt-4 text-[var(--mm-ink-subtle)]">{t("footer.built")}</MonoLabel>
            <p className="mt-2 text-xs text-[var(--mm-ink-subtle)]">Photos: Jingwei Ke, Davies Designs Studio / <a className="underline underline-offset-2" href="https://unsplash.com" target="_blank" rel="noreferrer">Unsplash</a></p>
          </div>
          <div className="mm-safety-layer flex flex-col gap-2 sm:items-end">
            <p className="text-sm font-medium">{t("footer.help")}</p>
            <div className="flex flex-wrap gap-2">
              <a href={`tel:${HELPLINES.teleManas.tel}`} className="inline-flex min-h-11 items-center rounded-full bg-[var(--mm-ink)] px-4 text-sm font-medium text-[var(--mm-ink-inverse)]">Tele-MANAS {HELPLINES.teleManas.display}</a>
              <a href={`tel:${HELPLINES.emergency.tel}`} className="inline-flex min-h-11 items-center rounded-full border border-[var(--mm-border-strong)] px-4 text-sm font-medium">{HELPLINES.emergency.display}</a>
            </div>
            <LocaleSwitcher className="mt-2" />
          </div>
        </div>
      </footer>
    </div>
  );
}
