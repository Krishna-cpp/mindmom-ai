/**
 * Cinematic landing: a server-rendered scroll story over one continuous lavender world.
 * LCP is the hero headline (HTML text); the particle canvas mounts later, during idle time.
 * Sections: hero · why (cited stats only) · meet · companion preview (scripted, labelled) · how · roles (gallery arc)
 * · privacy & safety · get started · footer (helplines + disclaimer).
 */
import { ArrowRight, ArrowUpRight, Baby, HandHeart, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { HELPLINES } from "../crisis/helplines";
import { LocaleSwitcher } from "../i18n/locale-switcher";
import { DisplayTitle, GlassCard, GlassPanel, MonoLabel, Scrim } from "../cinematic/glass";
import { GalleryArc } from "../cinematic/gallery-arc";
import { RevealObserver } from "../cinematic/reveal-observer";
import { landingStats } from "./stats";
import { WorldBackdrop } from "./world-backdrop";

const PRIMARY =
  "inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--mm-ink)] px-6 text-[15px] font-medium text-[var(--mm-ink-inverse)] transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mm-focus)]";
const SECONDARY =
  "mm-glass inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-[15px] font-medium text-[var(--mm-ink)] transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mm-focus)]";

export async function CinematicLanding() {
  const t = await getTranslations("cine");
  const stats = [landingStats[0]!, landingStats[2]!];
  const roleIcons = [<Baby key="m" className="size-6" />, <Stethoscope key="c" className="size-6" />, <HandHeart key="a" className="size-6" />, <UserRound key="f" className="size-6" />, <ShieldCheck key="ad" className="size-6" />];
  const roles = (t.raw("roles.cards") as Array<{ t: string; b: string }>).map((c, i) => ({ title: c.t, body: c.b, icon: roleIcons[i] }));
  const steps = t.raw("how.steps") as Array<{ t: string; b: string }>;
  const lines = t.raw("companion.lines") as string[];
  const points = t.raw("privacy.points") as string[];

  return (
    <div data-theme="mother" className="relative isolate text-[var(--mm-ink)]">
      <WorldBackdrop />
      <RevealObserver />

      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between bg-gradient-to-b from-[#21152f40] to-transparent px-[var(--mm-gutter)] pb-6 pt-3">
        <Link href="/" className="font-display text-2xl tracking-[-0.01em] text-white drop-shadow-sm">MindMom</Link>
        <nav aria-label="Sections" className="hidden items-center gap-8 sm:flex">
          {(["why", "how", "privacy"] as const).map((k) => (
            <a key={k} href={`#${k}`} className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/90 hover:text-white">{t(`nav.${k}`)}</a>
          ))}
        </nav>
        <Link href="/signin" className="mm-glass inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium">
          {t("nav.start")} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </header>

      <section className="relative flex min-h-[100svh] flex-col justify-end px-[var(--mm-gutter)] pb-16 pt-28 sm:pb-20">
        <div className="max-w-[1100px]">
          <MonoLabel as="p" className="text-white/90">{t("hero.label")}</MonoLabel>
          <DisplayTitle lead={t("hero.titleLead")} em={t("hero.titleEm")} className="mt-4 text-white [text-shadow:0_2px_24px_#21152f55]" />
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/95 [text-shadow:0_1px_12px_#21152f66]">{t("hero.body")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signin" className={PRIMARY}>{t("hero.start")} <ArrowRight className="size-4" aria-hidden /></Link>
            <Link href="/demo" className={SECONDARY}>{t("hero.demo")} <ArrowUpRight className="size-4" aria-hidden /></Link>
          </div>
          <MonoLabel as="p" className="mt-6 text-white/80">{t("hero.note")}</MonoLabel>
        </div>
      </section>

      <section id="why" className="relative px-[var(--mm-gutter)] py-28">
        <GlassPanel className="mm-reveal mx-auto max-w-[1100px]">
          <MonoLabel as="p" className="text-[var(--mm-accent)]">{t("why.label")}</MonoLabel>
          <DisplayTitle as="h2" size="lg" lead={t("why.titleLead")} em={t("why.titleEm")} className="mt-4" />
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--mm-ink-muted)]">{t("why.body")}</p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {stats.map((s) => (
              <figure key={s.label} className="border-t border-[var(--mm-border)] pt-5">
                <blockquote className="font-display text-3xl leading-tight">{s.label}</blockquote>
                <figcaption className="mt-3 text-sm text-[var(--mm-ink-muted)]">
                  {t("why.source")}: <a className="underline underline-offset-2" href={s.source.url} target="_blank" rel="noreferrer">{s.source.title}{s.source.year ? `, ${s.source.year}` : ""}</a>
                </figcaption>
              </figure>
            ))}
          </div>
        </GlassPanel>
      </section>

      <section className="relative px-[var(--mm-gutter)] py-28">
        <div className="mm-reveal mx-auto max-w-[1100px] sm:ml-auto sm:mr-0 sm:max-w-[560px]">
          <Scrim className="p-8">
            <MonoLabel as="p" className="text-white/85">{t("meet.label")}</MonoLabel>
            <DisplayTitle as="h2" size="lg" lead={t("meet.titleLead")} em={t("meet.titleEm")} className="mt-4 text-white" />
            <p className="mt-5 text-lg leading-relaxed text-white/90">{t("meet.body")}</p>
          </Scrim>
        </div>
      </section>

      <section className="relative px-[var(--mm-gutter)] py-28">
        <GlassPanel className="mm-reveal mx-auto max-w-[760px]">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <MonoLabel as="p" className="text-[var(--mm-accent)]">{t("companion.label")}</MonoLabel>
            <MonoLabel as="p" className="rounded-full bg-[var(--mm-accent-soft)] px-3 py-1 text-[var(--mm-accent-soft-ink)]">{t("companion.preview")}</MonoLabel>
          </div>
          <h2 className="mt-4 font-display text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight">{t("companion.title")}</h2>
          <ol className="mt-8 flex flex-col gap-3">
            {lines.map((line, i) => (
              <li key={i} className={`mm-reveal max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${i % 2 ? "self-start bg-[var(--mm-accent-soft)] text-[var(--mm-accent-soft-ink)]" : "self-end bg-[var(--mm-ink)] text-[var(--mm-ink-inverse)]"}`}>
                {line}
              </li>
            ))}
          </ol>
        </GlassPanel>
      </section>

      <section id="how" className="relative px-[var(--mm-gutter)] py-28">
        <div className="mx-auto max-w-[1100px]">
          <Scrim className="mm-reveal inline-block px-8 py-6">
            <MonoLabel as="p" className="text-white/85">{t("how.label")}</MonoLabel>
            <DisplayTitle as="h2" size="lg" lead={t("how.titleLead")} em={t("how.titleEm")} className="mt-3 text-white" />
          </Scrim>
          <ol className="mt-10 grid gap-4 sm:grid-cols-3">
            {steps.map((s, i) => (
              <GlassCard as="li" key={s.t} className="mm-reveal">
                <MonoLabel className="text-[var(--mm-accent)]">0{i + 1}</MonoLabel>
                <h3 className="mt-3 font-display text-2xl uppercase leading-none">{s.t}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--mm-ink-muted)]">{s.b}</p>
              </GlassCard>
            ))}
          </ol>
          <MonoLabel as="p" className="mt-6 text-white/85">{t("how.note")}</MonoLabel>
        </div>
      </section>

      <section className="relative bg-[#07040b] pb-24 pt-48" data-theme="clinic">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-40 h-40 bg-gradient-to-b from-transparent to-[#07040b]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-40 h-40 bg-gradient-to-t from-transparent to-[#07040b]" />
        <div className="mx-auto max-w-[1200px] px-[var(--mm-gutter)] text-center">
          <MonoLabel as="p" className="mm-reveal text-[var(--mm-accent)]">{t("roles.label")}</MonoLabel>
          <DisplayTitle as="h2" size="lg" lead={t("roles.titleLead")} em={t("roles.titleEm")} className="mm-reveal mt-3 text-[var(--mm-ink)]" />
        </div>
        <GalleryArc items={roles} className="mt-6" />
      </section>

      <section id="privacy" className="relative px-[var(--mm-gutter)] py-28">
        <GlassPanel className="mm-reveal mx-auto max-w-[1100px]">
          <MonoLabel as="p" className="text-[var(--mm-accent)]">{t("privacy.label")}</MonoLabel>
          <DisplayTitle as="h2" size="lg" lead={t("privacy.titleLead")} em={t("privacy.titleEm")} className="mt-4" />
          <ul className="mt-8 grid gap-6 sm:grid-cols-3">
            {points.map((p) => (
              <li key={p} className="border-t border-[var(--mm-border)] pt-4 text-[16px] leading-relaxed">{p}</li>
            ))}
          </ul>
        </GlassPanel>
      </section>

      <section className="relative flex min-h-[70svh] items-center px-[var(--mm-gutter)] py-28">
        <div className="mm-reveal mx-auto max-w-[900px] text-center">
          <MonoLabel as="p" className="text-[var(--mm-ink-muted)]">{t("start.label")}</MonoLabel>
          <DisplayTitle as="h2" lead={t("start.titleLead")} em={t("start.titleEm")} className="mt-4" />
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/signin" className={PRIMARY}>{t("start.start")} <ArrowRight className="size-4" aria-hidden /></Link>
            <Link href="/demo" className={SECONDARY}>{t("start.demo")} <ArrowUpRight className="size-4" aria-hidden /></Link>
          </div>
        </div>
      </section>

      <footer className="relative border-t border-[var(--mm-border)] bg-[var(--mm-bg)] px-[var(--mm-gutter)] py-10">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-lg">
            <p className="font-display text-2xl">MindMom</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--mm-ink-muted)]">{t("footer.disclaimer")}</p>
            <MonoLabel as="p" className="mt-4 text-[var(--mm-ink-subtle)]">{t("footer.built")}</MonoLabel>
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
