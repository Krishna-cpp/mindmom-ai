/**
 * Landing — a Server Component. Hero (one sentence + one line + two buttons), three short sections,
 * footer. The only client islands are the Button links and the language switcher.
 */
import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Logo } from "../brand/logo";
import { HELPLINES } from "../crisis/helplines";
import { LocaleSwitcher } from "../i18n/locale-switcher";
import { Button } from "../ui/button";
import { landingStats } from "./stats";

const em = (chunks: React.ReactNode) => <em className="italic text-accent">{chunks}</em>;

function Section({ id, kicker, title, children }: { id: string; kicker: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-border py-16 md:py-24">
      <p className="text-callout font-medium text-accent">{kicker}</p>
      <h2 id={id} className="mt-3 max-w-[22ch] font-display text-title-1 text-ink md:text-[2.25rem] md:leading-[1.15]">
        {title}
      </h2>
      <div className="mt-6 max-w-[34rem] text-callout text-ink-muted">{children}</div>
    </section>
  );
}

function Points({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((p) => (
        <li key={p} className="flex gap-3">
          <span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-ink-subtle" />
          <span>{p}</span>
        </li>
      ))}
    </ul>
  );
}

export async function Landing() {
  const t = await getTranslations("landing");
  const ta = await getTranslations("common.a11y");
  const stat = landingStats[0];
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[300] rounded-pill bg-ink px-5 py-3 text-ink-inverse focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {ta("skip")}
      </a>
      <div className="mx-auto w-full max-w-3xl px-5 md:px-8">
        <header className="flex h-20 items-center">
          <Link href="/" aria-label="MindMom home" className="rounded-pill">
            <Logo className="text-[1.4rem]" />
          </Link>
        </header>

        <main id="main">
          <section className="pb-20 pt-12 md:pb-28 md:pt-24">
            <h1 className="max-w-[18ch] font-display text-[2.5rem] leading-[1.08] tracking-[-0.02em] text-ink md:text-[3.75rem]">
              {t.rich("hero.title", { em })}
            </h1>
            <p className="mt-6 max-w-[32rem] text-headline text-ink-muted">{t("hero.body")}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/demo">{t("hero.ctaDemo")}</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/clinic">{t("hero.ctaClinic")}</Link>
              </Button>
            </div>
          </section>

          <Section id="problem" kicker={t("problem.kicker")} title={t("problem.title")}>
            <p>{t("problem.body")}</p>
            {stat && (
              <p className="mt-6 border-l-2 border-border-strong pl-4 text-ink">
                {t("problem.stat")}{" "}
                <a
                  href={stat.source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline text-ink-muted underline decoration-border-strong underline-offset-4 hover:text-ink"
                >
                  {t("problem.source")}: {stat.source.title}
                  {stat.source.year ? `, ${stat.source.year}` : ""}
                  <ArrowUpRight aria-hidden className="ml-0.5 inline size-3.5 align-[-2px]" />
                </a>
              </p>
            )}
          </Section>

          <Section id="how" kicker={t("how.kicker")} title={t("how.title")}>
            <Points items={t.raw("how.points") as string[]} />
          </Section>

          <Section id="trust" kicker={t("trust.kicker")} title={t("trust.title")}>
            <Points items={t.raw("trust.points") as string[]} />
          </Section>
        </main>

        <footer className="border-t border-border py-12 text-subhead text-ink-muted">
          <p className="text-ink">{t("footer.helplines")}</p>
          <p className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
            <a href={`tel:${HELPLINES.teleManas.tel}`} className="tap inline-flex items-center font-medium text-ink underline-offset-4 hover:underline">
              {t("footer.teleManas")} {HELPLINES.teleManas.display}
            </a>
            <a href={`tel:${HELPLINES.emergency.tel}`} className="tap inline-flex items-center font-medium text-ink underline-offset-4 hover:underline">
              {t("footer.emergency")} {HELPLINES.emergency.display}
            </a>
          </p>
          <p className="mt-6 max-w-[40rem]">{t("footer.disclaimer")}</p>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <nav aria-label="More" className="flex gap-6">
              <Link href="/mom" className="tap inline-flex items-center hover:text-ink">
                {t("footer.mom")}
              </Link>
              <Link href="/asha" className="tap inline-flex items-center hover:text-ink">
                {t("footer.asha")}
              </Link>
            </nav>
            <LocaleSwitcher />
          </div>
          <p className="mt-8 text-ink-subtle">{t("footer.built")}</p>
        </footer>
      </div>
    </>
  );
}
