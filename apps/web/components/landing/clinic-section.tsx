"use client";

import { Activity, Bell, Command, Inbox, LayoutGrid, Search, Settings, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { ThemeScope } from "../theme";
import { TierChip, type Tier } from "../ui/chip";
import { Kbd } from "../ui/kbd";
import { cn } from "../ui/cn";

const SPARKS: Record<Tier, string> = {
  elevated: "M0,8 L10,9 L20,7 L30,10 L40,14 L50,15 L60,19 L70,21 L80,24",
  watch: "M0,12 L10,10 L20,13 L30,12 L40,15 L50,14 L60,17 L70,16 L80,18",
  low: "M0,14 L10,12 L20,15 L30,13 L40,14 L50,12 L60,14 L70,13 L80,13",
  urgent: "M0,8 L80,24",
};

export function ClinicSection() {
  const t = useTranslations("landing.clinic");
  const tt = useTranslations("clinic.tiers");
  const rows = t.raw("previewRows") as { name: string; why: string; tier: Tier }[];
  const features = t.raw("features") as string[];
  return (
    <ThemeScope theme="clinic" as="section" id="clinic" className="relative overflow-hidden rounded-t-[40px] py-28 sm:rounded-t-[64px] sm:py-40">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[900px] -translate-x-1/2 opacity-40 blur-3xl"
        style={{ background: "radial-gradient(closest-side, #f0a07e33, transparent)" }}
      />
      <div className="container-mm relative">
        <p data-fade className="mb-6 text-footnote font-semibold uppercase tracking-[0.14em] text-accent">
          {t("kicker")}
        </p>
        <div className="grid gap-10 lg:grid-cols-12">
          <h2 className="font-display text-[clamp(2.25rem,1.4rem+3vw,4.75rem)] leading-[1] tracking-[-0.025em] lg:col-span-7">
            <span data-fade className="block">
              {t("title")}
            </span>
            <span data-fade className="block italic text-accent">
              {t("titleEm")}
            </span>
          </h2>
          <div className="self-end lg:col-span-4 lg:col-start-9">
            <p data-fade className="text-[1.0625rem] leading-relaxed text-ink-muted">
              {t("body")}
            </p>
            <ul data-fade-stagger className="mt-6 flex flex-col gap-2 text-subhead text-ink">
              {features.map((f) => (
                <li key={f} className="flex items-center gap-2.5">
                  <span className="size-1 rounded-full bg-accent" /> {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* console window */}
        <div
          data-fade
          className="mt-16 overflow-hidden rounded-xl bg-surface shadow-lg ring-1 ring-border md:mt-24"
          style={{ boxShadow: "0 40px 120px -30px #000, 0 0 0 1px #ffffff0a inset" }}
        >
          <div className="flex h-11 items-center gap-2 border-b border-border px-4">
            <span className="size-3 rounded-full bg-[#ff5f57]/80" />
            <span className="size-3 rounded-full bg-[#febc2e]/80" />
            <span className="size-3 rounded-full bg-[#28c840]/80" />
            <div className="mx-auto flex h-7 w-full max-w-sm items-center gap-2 rounded-md bg-surface-sunken px-3 text-footnote text-ink-subtle ring-1 ring-border">
              <Search className="size-3.5" />
              <span className="flex-1 truncate">Search mothers, jump to…</span>
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </div>
          </div>
          <div className="grid min-h-[380px] grid-cols-[52px_1fr] md:grid-cols-[200px_1fr_300px]">
            <aside className="flex flex-col gap-1 border-r border-border p-2 text-subhead text-ink-muted">
              {[
                { i: <Inbox />, l: t("previewTitle"), active: true },
                { i: <Users />, l: "Mothers" },
                { i: <Bell />, l: "Alerts" },
                { i: <LayoutGrid />, l: "Cohorts" },
                { i: <Activity />, l: "Audit" },
                { i: <Settings />, l: "Settings" },
              ].map((n) => (
                <span
                  key={n.l}
                  className={cn(
                    "flex h-9 items-center gap-2.5 rounded-md px-2.5 [&_svg]:size-4 [&_svg]:shrink-0",
                    n.active && "bg-white/[0.06] text-ink",
                  )}
                >
                  {n.i}
                  <span className="hidden md:inline">{n.l}</span>
                </span>
              ))}
            </aside>
            <div className="min-w-0">
              <div className="flex h-12 items-center justify-between border-b border-border px-5">
                <span className="text-subhead font-semibold">{t("previewTitle")}</span>
                <span className="text-footnote text-ink-subtle tabular">3 · sorted by drift</span>
              </div>
              <ul data-fade-stagger>
                {rows.map((r, i) => (
                  <li
                    key={r.name}
                    className={cn(
                      "grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-border px-5 py-4 sm:grid-cols-[1fr_96px_auto]",
                      i === 0 && "bg-white/[0.03] shadow-[inset_2px_0_0_var(--mm-accent)]",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-subhead font-medium text-ink">{r.name}</span>
                      <span className="block truncate text-footnote text-ink-muted">{r.why}</span>
                    </span>
                    <svg viewBox="0 0 80 30" className="hidden h-7 w-24 sm:block" aria-hidden>
                      <path d={SPARKS[r.tier]} fill="none" stroke={`var(--mm-tier-${r.tier})`} strokeWidth="1.6" strokeLinejoin="round" />
                    </svg>
                    <TierChip tier={r.tier} label={tt(r.tier)} size="sm" />
                  </li>
                ))}
              </ul>
            </div>
            <div className="hidden border-l border-border p-5 md:block">
              <p className="text-caption font-medium uppercase tracking-[0.1em] text-ink-subtle">Why flagged</p>
              <p className="mt-2 text-subhead text-ink">{rows[0]?.why}</p>
              <div className="mt-5 space-y-3">
                {[
                  { l: "Sleep", v: 72, c: "var(--mm-tier-elevated)" },
                  { l: "Speech energy", v: 54, c: "var(--mm-tier-elevated)" },
                  { l: "Mood check-ins", v: 38, c: "var(--mm-tier-watch)" },
                  { l: "Support at home", v: 22, c: "var(--mm-tier-low)" },
                ].map((b) => (
                  <div key={b.l}>
                    <div className="flex justify-between text-footnote text-ink-muted">
                      <span>{b.l}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-pill bg-white/[0.06]">
                      <div className="h-full rounded-pill" style={{ width: `${b.v}%`, background: b.c }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-6 flex items-center gap-2 text-footnote text-ink-subtle">
                <Command className="size-3.5" /> E to escalate · J/K to move
              </p>
            </div>
          </div>
        </div>
        <p className="mt-4 text-caption text-ink-subtle">{t("illustrative")}</p>
      </div>
    </ThemeScope>
  );
}
