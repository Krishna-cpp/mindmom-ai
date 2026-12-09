/**
 * Landing: full-bleed lake photograph hero (next/image, priority) with the companion's ribbon orb floating on the
 * right, then editorial sections alternating plum #21152F / ivory #F8F4FA. The particle canvas mounts on its own a
 * moment after load on desktop (on first interaction elsewhere); a still frame of the real orb is the look until then.
 * Motion (components/cinematic/fx.tsx + globals.css "Motion system"): word-by-word headlines, fade-up on scroll with
 * one shared easing curve, draw-in underlines, magnetic primary buttons, tilt + glare on the role cards, count-up
 * stats, a scroll-lit privacy line, an auto-hiding header and a scroll progress bar. All off under reduced motion.
 * Help (footer helplines) is never animated.
 * Sections: hero · why (cited stats only) · meet · companion preview (scripted, labelled) · how · roles (gallery arc)
 * · privacy & safety · get started · footer (helplines + disclaimer).
 */
import { ArrowRight, ArrowUpRight, Baby, HandHeart, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { HELPLINES } from "../crisis/helplines";
import { LocaleSwitcher } from "../i18n/locale-switcher";
import { DisplayTitle, MonoLabel, SectionHeader } from "../cinematic/glass";
import { HeroPhoto } from "../cinematic/backdrops";
import { Scene } from "../cinematic/scene/scene";
import { OrbStill } from "../cinematic/world";
import { GalleryArc } from "../cinematic/gallery-arc";
import { MotionGate, RevealObserver } from "../cinematic/reveal-observer";
import { AutoHideHeader, CountUp, Magnetic, ScrollWords } from "../cinematic/fx";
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
    <div data-theme="mother" data-mm-motion className="relative isolate bg-[#F8F4FA] text-[var(--mm-ink)]">
      <MotionGate />
      <RevealObserver />
      <div aria-hidden className="mm-progress" />

      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-ink">
        {t("nav.skip")}
      </a>
      <AutoHideHeader className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[var(--mm-gutter)] py-3 [&_a:focus-visible]:outline-white">
        <Link href="/" className="font-display text-2xl tracking-[-0.01em] text-white">MindMom</Link>
        <nav aria-label="Sections" className="hidden items-center gap-8 sm:flex">
          {(["why", "how", "privacy"] as const).map((k) => (
            <a key={k} href={`#${k}`} className="mm-underline font-mono text-[11px] uppercase tracking-[0.14em] text-white/90 hover:text-white">{t(`nav.${k}`)}</a>
          ))}
        </nav>
        <Link href="/signin" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/90 px-5 text-sm font-medium text-[#21152F] hover:bg-white">
          {t("nav.start")} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </AutoHideHeader>

      <main id="main-content" tabIndex={-1}>
        {/* HERO: full-bleed lake photograph, the companion's ribbon orb floating over the water on the right */}
        <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden px-[var(--mm-gutter)] pb-16 pt-28 text-white sm:pb-20">
          <HeroPhoto />
          <div aria-hidden className="pointer-events-none absolute right-[2%] top-[12%] -z-[5] hidden aspect-square h-[min(76vh,56vw)] md:block">
            {/* soft, transparent dark glow only: the lake shows through */}
            <div className="absolute inset-[-10%] rounded-full bg-[radial-gradient(circle,#0b061659_0%,#0b061633_40%,#0b061600_68%)]" />
            <Scene mode="orb" orbState="idle" className="absolute inset-0" still={<OrbStill className="block h-full w-full" sizes="(min-width: 1024px) 56vw, 90vw" />} />
          </div>
          <div className="max-w-[760px]">
            <MonoLabel as="p" className="inline-flex items-center gap-3 text-white/90 before:h-px before:w-6 before:bg-current">{t("hero.label")}</MonoLabel>
            <DisplayTitle lead={t("hero.titleLead")} em={t("hero.titleEm")} reveal="load" className="mt-4 text-white" />
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/95">{t("hero.body")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic><Link href="/signin" className={PRIMARY_ON_DARK}>{t("hero.start")} <ArrowRight className="size-4" aria-hidden /></Link></Magnetic>
              <Link href="/demo" className={SECONDARY_ON_DARK}>{t("hero.demo")} <ArrowUpRight className="size-4" aria-hidden /></Link>
            </div>
            <MonoLabel as="p" className="mt-6 text-white/80">{t("hero.note")}</MonoLabel>
          </div>
        </section>

        {/* editorial sections: ivory / plum, alternating */}
        <section id="why" className={IVORY}>
          <div className="mx-auto max-w-[1100px]">
            <SectionHeader label={t("why.label")} lead={t("why.titleLead")} em={t("why.titleEm")} />
            <p className="mm-reveal mt-6 max-w-2xl text-lg leading-relaxed text-[var(--mm-ink-muted)]">{t("why.body")}</p>
            <div className="mt-14 grid gap-10 sm:grid-cols-2">
              {stats.map((s, i) => (
                <figure key={s.label} className="mm-reveal border-t border-[#21152f26] pt-6" style={{ ["--d" as string]: i * 120 }}>
                  <p className="font-display text-[clamp(3.5rem,7vw,5.5rem)] leading-none text-[#5b3f8c]">
                    <CountUp to={s.value} decimals={s.decimals} prefix={s.prefix} suffix={s.suffix ?? "%"} />
                  </p>
                  <blockquote className="mt-4 font-display text-2xl leading-tight">{s.label}</blockquote>
                  <figcaption className="mt-3 text-sm text-[var(--mm-ink-muted)]">
                    {t("why.source")}: <a className="mm-underline mm-underline-static" href={s.source.url} target="_blank" rel="noreferrer">{s.source.title}{s.source.year ? `, ${s.source.year}` : ""}</a>
                    {s.footnote && <span className="block">{s.footnote}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className={PLUM}>
          <div className="mx-auto grid max-w-[1100px] gap-10 sm:grid-cols-[1fr_1.1fr] sm:items-end">
            <SectionHeader tone="dark" label={t("meet.label")} lead={t("meet.titleLead")} em={t("meet.titleEm")} />
            <p className="mm-reveal text-lg leading-relaxed text-white/85">{t("meet.body")}</p>
          </div>
        </section>

        {/* companion preview on a dark "stage" panel: soft glow + film grain */}
        <section className={IVORY}>
          <div className="mm-reveal mm-grain mx-auto max-w-[900px] overflow-hidden rounded-[36px] bg-[#120a1e] text-white shadow-[0_30px_80px_-20px_rgba(33,21,47,.45)]">
            <div aria-hidden className="absolute -right-1/4 -top-1/2 aspect-square w-[80%] rounded-full bg-[radial-gradient(circle,#8f6bff40_0%,#8f6bff00_65%)]" />
            <div aria-hidden className="absolute -bottom-1/3 -left-1/4 aspect-square w-[60%] rounded-full bg-[radial-gradient(circle,#ff8a4c26_0%,#ff8a4c00_65%)]" />
            <div className="relative z-[2] p-8 sm:p-14">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <MonoLabel as="p" className="inline-flex items-center gap-3 text-[#c9b2ff] before:h-px before:w-6 before:bg-current">{t("companion.label")}</MonoLabel>
                <MonoLabel as="p" className="rounded-full border border-white/20 px-3 py-1 text-white/80">{t("companion.preview")}</MonoLabel>
              </div>
              <h2 className="mt-4 font-display text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight">{t("companion.title")}</h2>
              <ol className="mt-10 flex flex-col gap-3">
                {lines.map((line, i) => (
                  <li key={i} className={`mm-reveal max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${i % 2 ? "self-start bg-white/10 text-white" : "self-end bg-[#efe6fb] text-[#21152F]"}`} style={{ ["--d" as string]: i * 90 }}>
                    {line}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="how" className={PLUM}>
          <div className="mx-auto max-w-[1100px]">
            <SectionHeader tone="dark" label={t("how.label")} lead={t("how.titleLead")} em={t("how.titleEm")} />
            <ol className="mt-14 grid gap-10 sm:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.t} className="mm-reveal border-t border-white/20 pt-6" style={{ ["--d" as string]: i * 120 }}>
                  <MonoLabel className="text-[#c9b2ff]">0{i + 1}</MonoLabel>
                  <h3 className="mt-3 font-display text-2xl uppercase leading-none text-white">{s.t}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-white/80">{s.b}</p>
                </li>
              ))}
            </ol>
            <MonoLabel as="p" className="mm-reveal mt-10 text-white/70">{t("how.note")}</MonoLabel>
          </div>
        </section>

        <section className="relative bg-[#07040b] pb-28 pt-28" data-theme="clinic">
          <div className="mx-auto max-w-[1200px] px-[var(--mm-gutter)]">
            <SectionHeader tone="dark" align="center" label={t("roles.label")} lead={t("roles.titleLead")} em={t("roles.titleEm")} />
          </div>
          <GalleryArc items={roles} className="mt-6" />
        </section>

        <section id="privacy" className={IVORY}>
          <div className="mx-auto max-w-[1100px]">
            <SectionHeader label={t("privacy.label")} lead={t("privacy.titleLead")} em={t("privacy.titleEm")} />
            {/* the first promise, large, lighting up word by word as it scrolls past */}
            <ScrollWords text={points[0]!} className="mt-14 max-w-4xl font-display text-[clamp(1.9rem,3.8vw,3.25rem)] leading-[1.1] text-[#21152F]" />
            <ul className="mt-14 grid gap-10 sm:grid-cols-2">
              {points.slice(1).map((p, i) => (
                <li key={p} className="mm-reveal border-t border-[#21152f26] pt-6 text-[16px] leading-relaxed" style={{ ["--d" as string]: i * 120 }}>{p}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className={`${PLUM} flex min-h-[60svh] items-center`}>
          <div className="mx-auto max-w-[900px] text-center">
            <MonoLabel as="p" className="mm-reveal text-white/70">{t("start.label")}</MonoLabel>
            <DisplayTitle as="h2" lead={t("start.titleLead")} em={t("start.titleEm")} reveal="scroll" className="mt-4 text-white" />
            <div className="mm-reveal mt-10 flex flex-wrap justify-center gap-3">
              <Magnetic><Link href="/signin" className={PRIMARY_ON_DARK}>{t("start.start")} <ArrowRight className="size-4" aria-hidden /></Link></Magnetic>
              <Link href="/demo" className={SECONDARY_ON_DARK}>{t("start.demo")} <ArrowUpRight className="size-4" aria-hidden /></Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-[#21152f1a] bg-[#F8F4FA] px-[var(--mm-gutter)] py-12">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-lg">
            <p className="font-display text-2xl">MindMom</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--mm-ink-muted)]">{t("footer.disclaimer")}</p>
            <MonoLabel as="p" className="mt-4 text-[var(--mm-ink-subtle)]">{t("footer.built")}</MonoLabel>
            <p className="mt-2 text-xs text-[var(--mm-ink-subtle)]">Photos: Jingwei Ke, Davies Designs Studio / <a className="mm-underline mm-underline-static" href="https://unsplash.com" target="_blank" rel="noreferrer">Unsplash</a></p>
          </div>
          {/* help is never animated */}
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
