"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import * as React from "react";
import { Logo } from "../brand/logo";
import { LocaleSwitcher } from "../i18n/locale-switcher";
import { Button } from "../ui/button";
import { cn } from "../ui/cn";

export function LandingNav() {
  const t = useTranslations("common.nav");
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        className={cn(
          "mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 rounded-pill pl-4 pr-2 transition-[background-color,box-shadow,backdrop-filter] duration-500 ease-out sm:h-16 sm:pl-6",
          scrolled ? "bg-surface-raised/70 shadow-md ring-1 ring-border/60 backdrop-blur-xl backdrop-saturate-150" : "bg-transparent",
        )}
      >
        <Link href="/" aria-label="MindMom home" className="rounded-pill">
          <Logo className="text-[1.45rem] sm:text-[1.6rem]" />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {[
            { href: "/mom", label: t("forMothers") },
            { href: "/clinic", label: t("forClinicians") },
            { href: "/asha", label: t("forAsha") },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-pill px-4 py-2.5 text-subhead font-medium text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LocaleSwitcher className="hidden sm:inline-flex" />
          <Button asChild variant="inverse" size="sm" className="h-11 pl-5 pr-4">
            <Link href="/demo" data-cursor="Watch">
              <span className="hidden sm:inline">{t("demo")}</span>
              <span className="sm:hidden">Demo</span>
              <ArrowUpRight aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
