"use client";

import { RefreshCw, Search, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { EmptyState } from "../ui/empty-state";
import { Skeleton } from "../ui/skeleton";
import { isForbidden, useApi, type AuditResponse } from "./api";
import { IntegrityBadge, auditLabel } from "./activity";
import { fmtDateTime } from "./format";
import { CButton, ErrorBlock } from "./primitives";
import { NotForRole, PageHeader } from "./shell";

/** Audit log: hash-chain integrity (verifyChain over every row) + the latest 100 entries. */
export function AuditView() {
  const tr = useTranslations("clinic");
  const q = useApi<AuditResponse>("/api/audit");
  const [needle, setNeedle] = React.useState("");
  if (q.error && isForbidden(q.error)) return <NotForRole />;
  const rows = (q.data?.entries ?? []).filter((e) => {
    const n = needle.trim().toLowerCase();
    return !n || [e.action, e.actorId, e.role, e.motherRef ?? "", e.entity, e.hash].some((x) => x.toLowerCase().includes(n));
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title={tr("audit.title")}
        subtitle={tr("audit.subtitle")}
        actions={
          <>
            <IntegrityBadge integrity={q.data?.integrity} />
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" />
              <input
                value={needle}
                onChange={(e) => setNeedle(e.target.value)}
                placeholder={tr("audit.filter")}
                aria-label={tr("audit.filter")}
                className="h-7 w-[220px] rounded-[7px] bg-surface pl-7 pr-2 text-[12.5px] ring-1 ring-inset ring-border placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-focus"
              />
            </div>
            <CButton icon={<RefreshCw />} loading={q.refreshing} onClick={() => void q.refetch()}>
              {tr("audit.refresh")}
            </CButton>
          </>
        }
      />
      <div className="border-b border-border px-5 py-2.5 text-[12px] text-ink-muted">
        <ShieldCheck className="mr-1.5 inline size-3.5 text-ink-subtle" aria-hidden />
        {tr("audit.explainer")}
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {q.loading && !q.data ? (
          Array.from({ length: 16 }, (_, i) => (
            <div key={i} className="flex h-9 items-center gap-4 border-b border-border/60 px-5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-48" />
              <Skeleton className="ml-auto h-3 w-32" />
            </div>
          ))
        ) : q.error ? (
          <div className="p-5">
            <ErrorBlock title={tr("states.loadFailed")} detail={q.error.message} onRetry={() => void q.refetch()} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState className="[&_h3]:font-sans [&_h3]:text-[15px] [&_h3]:font-semibold" visual={<ShieldCheck />} title={tr("audit.empty")} />
        ) : (
          <table className="w-full text-left text-[12.5px]">
            <thead className="sticky top-0 z-10 bg-bg text-[11px] uppercase tracking-[0.06em] text-ink-subtle">
              <tr className="border-b border-border">
                {["id", "time", "event", "actor", "mother", "entity", "hash"].map((h) => (
                  <th key={h} className="h-8 border-b border-border px-3 font-medium first:pl-5">
                    {tr(`audit.col.${h}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className="h-9 border-b border-border/60 hover:bg-ink/[0.03]">
                  <td className="px-3 pl-5 font-mono text-[11.5px] text-ink-subtle tabular">#{e.id}</td>
                  <td className="whitespace-nowrap px-3 font-mono text-[11.5px] text-ink-muted tabular">{fmtDateTime(e.at)}</td>
                  <td className="px-3">
                    <span className="text-ink">{auditLabel(e, tr as never)}</span>
                    <span className="ml-2 font-mono text-[11px] text-ink-subtle">{e.action}</span>
                  </td>
                  <td className="px-3 text-ink-muted">
                    {e.actorId} <span className="text-ink-subtle">· {e.role}</span>
                  </td>
                  <td className="px-3 font-mono text-[11.5px] text-ink-muted">{e.motherRef ?? "—"}</td>
                  <td className="px-3 font-mono text-[11.5px] text-ink-subtle">{e.entity}</td>
                  <td className="px-3 font-mono text-[11px] text-ink-subtle" title={`${e.hashPrev} → ${e.hash}`}>
                    {e.hashPrev.slice(0, 6)}→{e.hash.slice(0, 8)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
