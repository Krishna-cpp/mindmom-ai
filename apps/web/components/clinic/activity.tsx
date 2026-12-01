"use client";

import { Link2, ShieldAlert, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "../ui/cn";
import { Skeleton } from "../ui/skeleton";
import type { AuditEntry, AuditResponse, MotherAlert } from "./api";
import { fmtDateTime, triggerSummary, type T } from "./format";
import { KindGlyph, Panel } from "./primitives";

export function IntegrityBadge({ integrity }: { integrity: AuditResponse["integrity"] | undefined }) {
  const tr = useTranslations("clinic.audit");
  if (!integrity) return <Skeleton className="h-5 w-28 rounded-[5px]" />;
  return (
    <span
      data-testid="integrity"
      className={cn(
        "inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-[5px] px-1.5 text-[11px] font-medium ring-1 ring-inset",
        integrity.ok ? "bg-sage-soft text-sage-ink ring-sage/30" : "bg-tier-urgent-soft text-tier-urgent ring-tier-urgent/40",
      )}
      title={integrity.ok ? tr("chainOkTitle", { n: integrity.checked }) : tr("chainBrokenTitle", { id: integrity.brokenAt ?? "?" })}
    >
      {integrity.ok ? <ShieldCheck className="size-3" aria-hidden /> : <ShieldAlert className="size-3" aria-hidden />}
      {integrity.ok ? tr("chainOk", { n: integrity.checked }) : tr("chainBroken", { id: integrity.brokenAt ?? "?" })}
    </span>
  );
}

export function auditLabel(e: Pick<AuditEntry, "action">, tr: (k: string, v?: Record<string, string | number>) => string): string {
  const a = e.action;
  const m = /^alert\.action\.(\w+)$/.exec(a);
  if (m) return tr("actionsPast." + m[1]);
  const c = /^alert\.(\w+)\.(created|repeat)$/.exec(a);
  if (c) return tr(`audit.events.alert_${c[2]}`, { kind: tr(`kindsShort.${c[1]}`) });
  const known = ["mother.viewed", "mother.enrolled", "mother.erased", "consent.recorded", "fhir.exported", "checkin.created", "epds.submitted", "trusted_contact.notified.simulated", "demo.reset", "asha.pin.verified", "asha.mothers.listed"];
  if (known.includes(a)) return tr(`audit.events.${a.replace(/\./g, "_")}`);
  return a;
}

interface Item {
  at: string;
  kind: "alert" | "action" | "audit";
  title: string;
  detail?: string | null;
  actor?: string;
  glyph?: MotherAlert["kind"];
  hash?: string;
  count?: number;
}

/** Combined activity: flags raised, care-team actions (with notes) and the audit trail for this mother. */
export function ActivityTimeline({ alerts, audit, loading }: { alerts: MotherAlert[]; audit: AuditResponse | undefined; loading: boolean }) {
  const tr = useTranslations("clinic");
  const t = tr as unknown as T;
  const items = React.useMemo(() => {
    const out: Item[] = [];
    for (const a of alerts) {
      out.push({ at: a.createdAt, kind: "alert", title: `${tr(`kinds.${a.kind}`)} · ${triggerSummary(a, t)}`, glyph: a.kind });
      for (const x of a.actions) {
        const p = x.payload ?? {};
        out.push({
          at: x.createdAt,
          kind: "action",
          title: tr(`actionsPast.${x.type}`),
          detail: [p.note, p.scheduledFor ? tr("activity.for", { when: fmtDateTime(p.scheduledFor) }) : null].filter(Boolean).join(" · ") || null,
          actor: x.actorId,
        });
      }
    }
    // audit entries not already represented above; collapse consecutive "viewed"
    const rest = (audit?.entries ?? []).filter((e) => !/^alert\.action\./.test(e.action) && !/^alert\.\w+\.created$/.test(e.action));
    for (const e of rest) {
      const prev = out.at(-1);
      if (e.action === "mother.viewed" && prev?.kind === "audit" && prev.title === auditLabel(e, tr as never) && prev.actor === e.actorId) {
        prev.count = (prev.count ?? 1) + 1;
        continue;
      }
      out.push({ at: e.at, kind: "audit", title: auditLabel(e, tr as never), actor: e.actorId, hash: e.hash });
    }
    return out.sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 60);
  }, [alerts, audit, tr, t]);

  return (
    <Panel title={tr("activity.title")} eyebrow={tr("activity.sub")} actions={<IntegrityBadge integrity={audit?.integrity} />}>
      {loading && !audit ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-4" style={{ width: `${70 - i * 8}%` }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-[12.5px] text-ink-muted">{tr("activity.none")}</p>
      ) : (
        <ol className="relative flex flex-col">
          <span aria-hidden className="absolute bottom-2 left-[9px] top-2 w-px bg-border" />
          {items.map((it, i) => (
            <li key={i} className="relative grid grid-cols-[20px_minmax(0,1fr)_auto] items-start gap-x-2.5 py-1.5">
              <span className="relative z-10 mt-0.5 grid size-[19px] place-items-center rounded-full bg-surface">
                {it.glyph ? (
                  <KindGlyph kind={it.glyph} size={9} />
                ) : it.kind === "action" ? (
                  <span className="size-2 rounded-full bg-accent" />
                ) : (
                  <span className="size-1.5 rounded-full bg-ink-subtle" />
                )}
              </span>
              <div className="min-w-0">
                <p className={cn("text-[12.5px]", it.kind === "audit" ? "text-ink-muted" : "text-ink")}>
                  {it.title}
                  {it.count && it.count > 1 ? <span className="ml-1 font-mono text-[11px] text-ink-subtle">×{it.count}</span> : null}
                  {it.actor && <span className="ml-1.5 text-[11px] text-ink-subtle">{tr("activity.by", { who: it.actor })}</span>}
                </p>
                {it.detail && <p className="mt-0.5 whitespace-pre-wrap text-[12px] text-ink-muted">{it.detail}</p>}
              </div>
              <span className="flex items-center gap-2 pt-0.5 font-mono text-[10.5px] text-ink-subtle tabular">
                {it.hash && (
                  <span className="hidden items-center gap-0.5 xl:inline-flex" title={it.hash}>
                    <Link2 className="size-2.5" aria-hidden />
                    {it.hash.slice(0, 7)}
                  </span>
                )}
                {fmtDateTime(it.at)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
