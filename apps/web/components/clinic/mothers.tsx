"use client";

import type { RiskTier } from "@mindmom/shared";
import { Search, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "../ui/cn";
import { EmptyState } from "../ui/empty-state";
import { Skeleton } from "../ui/skeleton";
import { isForbidden } from "./api";
import { LOCALE_SHORT, ago } from "./format";
import { useNow } from "./live";
import { ErrorBlock, KindGlyph, TierText, isTypingTarget } from "./primitives";
import { NotForRole, PageHeader, useConsole } from "./shell";

type Sort = "risk" | "name" | "checkin";
const TIER_RANK: Record<RiskTier, number> = { urgent: 3, elevated: 2, watch: 1, low: 0 };

export function MothersList() {
  const tr = useTranslations("clinic");
  const router = useRouter();
  const { roster } = useConsole();
  const now = useNow(60_000);
  const [q, setQ] = React.useState("");
  const [sort, setSort] = React.useState<Sort>("risk");
  const [sel, setSel] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const rows = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    const list = (roster.data?.mothers ?? []).filter(
      (m) => !n || m.name.toLowerCase().includes(n) || m.pseudoId.includes(n) || m.region.includes(n) || m.locale === n,
    );
    return [...list].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "checkin") return +new Date(b.lastCheckInAt ?? 0) - +new Date(a.lastCheckInAt ?? 0);
      return (
        (b.activeAlerts && b.topAlertKind === "hard_crisis" ? 10 : 0) - (a.activeAlerts && a.topAlertKind === "hard_crisis" ? 10 : 0) ||
        TIER_RANK[b.latestScore?.tier ?? "low"] - TIER_RANK[a.latestScore?.tier ?? "low"] ||
        (b.latestScore?.probability ?? 0) - (a.latestScore?.probability ?? 0)
      );
    });
  }, [roster.data, q, sort]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("[role=dialog]")) return;
      if (isTypingTarget(e)) {
        if (e.key === "Escape") (e.target as HTMLElement).blur();
        return;
      }
      const k = e.key.toLowerCase();
      if (e.key === "/") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (k === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        setSel((s) => Math.min(rows.length - 1, s + 1));
      } else if (k === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        setSel((s) => Math.max(0, s - 1));
      } else if (e.key === "Enter" && rows[sel]) {
        e.preventDefault();
        router.push(`/clinic/m/${rows[sel]!.id}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, sel, router]);
  React.useEffect(() => {
    document.querySelector(`[data-mrow="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  if (roster.error && isForbidden(roster.error)) return <NotForRole />;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title={tr("mothersView.title")}
        subtitle={roster.data ? tr("mothersView.subtitle", { n: roster.data.mothers.length }) : tr("states.loading")}
        actions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={tr("mothersView.search")}
                aria-label={tr("mothersView.search")}
                className="h-7 w-[220px] rounded-[7px] bg-surface pl-7 pr-2 text-[12.5px] ring-1 ring-inset ring-border placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-focus"
              />
            </div>
            <div className="flex rounded-[7px] p-0.5 ring-1 ring-inset ring-border" role="radiogroup" aria-label={tr("mothersView.sort")}>
              {(["risk", "checkin", "name"] as Sort[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={sort === s}
                  onClick={() => setSort(s)}
                  className={cn("h-6 rounded-[5px] px-2 text-[12px]", sort === s ? "bg-ink/[0.08] text-ink" : "text-ink-muted hover:text-ink")}
                >
                  {tr(`mothersView.sort_${s}`)}
                </button>
              ))}
            </div>
          </div>
        }
      />
      <div className="grid h-8 shrink-0 grid-cols-[minmax(0,1.6fr)_70px_50px_80px_minmax(0,1.1fr)_90px_minmax(0,1fr)] items-center gap-3 border-b border-border px-5 text-[11px] font-medium uppercase tracking-[0.06em] text-ink-subtle">
        <span>{tr("queueView.colMother")}</span>
        <span>{tr("queueView.colWeeks")}</span>
        <span>{tr("queueView.colLang")}</span>
        <span>{tr("mothersView.colRegion")}</span>
        <span>{tr("mothersView.colScore")}</span>
        <span>{tr("mothersView.colCheckin")}</span>
        <span>{tr("mothersView.colFlags")}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {roster.loading && !roster.data ? (
          Array.from({ length: 14 }, (_, i) => (
            <div key={i} className="flex h-10 items-center gap-3 border-b border-border/60 px-5">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-3 w-12" />
              <Skeleton className="ml-auto h-3 w-24" />
            </div>
          ))
        ) : roster.error ? (
          <div className="p-5">
            <ErrorBlock title={tr("states.loadFailed")} detail={roster.error.message} onRetry={() => void roster.refetch()} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState className="[&_h3]:font-sans [&_h3]:text-[15px] [&_h3]:font-semibold" visual={<Users />} title={tr("mothersView.empty")} description={tr("mothersView.emptyBody")} />
        ) : (
          <ul role="listbox" aria-label={tr("mothersView.title")}>
            {rows.map((m, i) => (
              <li
                key={m.id}
                role="option"
                aria-selected={i === sel}
                data-mrow={i}
                onClick={() => router.push(`/clinic/m/${m.id}`)}
                onMouseEnter={() => setSel(i)}
                className={cn(
                  "grid h-10 cursor-pointer grid-cols-[minmax(0,1.6fr)_70px_50px_80px_minmax(0,1.1fr)_90px_minmax(0,1fr)] items-center gap-3 border-b border-border/60 px-5 text-[13px]",
                  i === sel ? "bg-ink/[0.055]" : "hover:bg-ink/[0.03]",
                )}
              >
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate font-medium">{m.name}</span>
                  <span className="truncate font-mono text-[11px] text-ink-subtle">{m.pseudoId}</span>
                </span>
                <span className="font-mono text-[12px] text-ink-muted tabular">{tr("common.weeksShort", { n: m.weeksPostpartum })}</span>
                <span className="font-mono text-[11.5px] text-ink-muted">{LOCALE_SHORT[m.locale] ?? m.locale}</span>
                <span className="text-[12px] text-ink-muted">{tr(`region.${m.region}`)}</span>
                <span className="flex items-center gap-2 text-[12px]">
                  {m.latestScore ? (
                    <>
                      <TierText tier={m.latestScore.tier} />
                      <span className="font-mono text-ink-subtle tabular">{Math.round(m.latestScore.probability * 100)}%</span>
                    </>
                  ) : (
                    <span className="text-ink-subtle">{tr("mothersView.noScore")}</span>
                  )}
                </span>
                <span className="font-mono text-[12px] text-ink-subtle tabular">{m.lastCheckInAt ? tr("mothersView.ago", { d: ago(m.lastCheckInAt, now) }) : "—"}</span>
                <span className="flex items-center gap-1.5 text-[12px] text-ink-muted">
                  {m.topAlertKind ? (
                    <>
                      <KindGlyph kind={m.topAlertKind} size={10} />
                      {tr(`kindsShort.${m.topAlertKind}`)}
                      {m.activeAlerts > 1 && <span className="font-mono text-[11px] text-ink-subtle">+{m.activeAlerts - 1}</span>}
                    </>
                  ) : (
                    <span className="text-ink-subtle">—</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
