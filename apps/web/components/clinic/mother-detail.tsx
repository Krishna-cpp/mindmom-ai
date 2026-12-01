"use client";

import { Check, FileJson, Maximize2, Minus, Table2, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "../ui/cn";
import { LoadingAnnouncer, Skeleton, SkeletonChart } from "../ui/skeleton";
import { ActionBar } from "./actions";
import { ActivityTimeline } from "./activity";
import { isForbidden, useApi, type AuditResponse, type DriftSeries, type MotherDetail as MD } from "./api";
import { FhirSheet } from "./fhir-sheet";
import { LOCALE_LABEL, isActive, triggerSummary, type T } from "./format";
import { CrisisBanner, EpdsBreakdown, Evidence, RiskCard, WhyFlagged } from "./insights";
import { useLiveEvent, useNow } from "./live";
import { CButton, ErrorBlock, Panel } from "./primitives";
import { NotForRole, useConsole } from "./shell";
import { Timeline, TimelineTable, buildTimeline } from "./timeline";

const CONSENT_KEYS = ["questionnaire", "textJournal", "voiceFeatures", "wearable", "shareSnippets", "trustedContact", "transcripts", "research"] as const;

/**
 * Mother detail — full page (/clinic/m/[id]) or right-side panel in the queue.
 * Reads GET /api/mothers/:id (audited server-side as mother.viewed), the ML drift
 * series (optional) and this mother's audit trail.
 */
export function MotherDetail({
  motherId,
  variant = "page",
  focusAlertId,
  onClose,
}: {
  motherId: string;
  variant?: "page" | "panel";
  focusAlertId?: string;
  onClose?: () => void;
}) {
  const tr = useTranslations("clinic");
  const t = tr as unknown as T;
  const { perms, alerts: queue } = useConsole();
  const now = useNow(30_000);
  const q = useApi<MD>(`/api/mothers/${motherId}`);
  const drift = useApi<DriftSeries>(`/api/mothers/${motherId}/drift`, { allowForbidden: true });
  const audit = useApi<AuditResponse>(q.data ? `/api/audit?motherRef=${encodeURIComponent(q.data.pseudoId)}` : null, { allowForbidden: true });
  const [fhirOpen, setFhirOpen] = React.useState(false);
  const [asTable, setAsTable] = React.useState(false);

  const refetchAll = React.useCallback(() => {
    void q.refetch();
    void audit.refetch();
    void queue.refetch();
  }, [q, audit, queue]);

  /* live: only refetch when the event concerns her (each GET is an audited view) */
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  useLiveEvent((e) => {
    const mine =
      ((e.type === "alert.created" || e.type === "score.updated" || e.type === "checkin.created") && e.motherId === motherId) ||
      (e.type === "alert.updated" && !!q.data?.alerts.some((a) => a.id === e.alertId));
    if (!mine) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void q.refetch();
      void audit.refetch();
      if (e.type !== "alert.updated") void drift.refetch();
    }, 400);
  });

  const model = React.useMemo(
    () =>
      q.data
        ? buildTimeline({ checkIns: q.data.checkIns, epds: q.data.epds, scores: q.data.scores, alerts: q.data.alerts, drift: drift.data })
        : null,
    [q.data, drift.data],
  );

  if (q.error && isForbidden(q.error)) return <NotForRole />;

  const panel = variant === "panel";
  const d = q.data;
  const latest = d?.scores.at(-1) ?? null;
  const prev = d && d.scores.length > 1 ? d.scores.at(-2)! : null;
  const crisis = d?.alerts.filter((a) => a.kind === "hard_crisis" && isActive(a.status)) ?? [];
  const activeAlerts = d?.alerts.filter((a) => isActive(a.status)) ?? [];
  const weeks = d ? Math.max(0, Math.floor((now - new Date(d.deliveryDate).getTime()) / (7 * 86_400_000))) : 0;
  const triggerLines = activeAlerts.filter((a) => a.kind !== "hard_crisis").map((a) => `${tr(`kindsShort.${a.kind}`)} (at flag) — ${triggerSummary(a, t)}`);

  return (
    <div className="@container flex h-full min-h-0 flex-col" data-testid="mother-detail">
      {/* ---------------- header ---------------- */}
      <div className="flex min-h-[52px] shrink-0 items-center gap-3 border-b border-border px-5">
        {d ? (
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lilac-soft text-[13px] font-semibold text-lilac-ink">
              {(d.name ?? d.pseudoId).slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em]">{d.name ?? tr("detail.unnamed")}</h1>
                <span className="truncate font-mono text-[11.5px] text-ink-subtle">{d.pseudoId}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 text-[11.5px] text-ink-muted">
                <span>{tr("detail.weeksPp", { n: weeks })}</span>
                <Dot />
                <span>{LOCALE_LABEL[d.locale] ?? d.locale}</span>
                <Dot />
                <span>{tr("detail.age", { band: d.ageBand })}</span>
                <Dot />
                <span>{tr(`region.${d.region}`)}</span>
                <Dot />
                <span>{tr("detail.literacy", { level: d.literacyProxy })}</span>
                {d.persona?.startsWith("persona:") && (
                  <>
                    <Dot />
                    <span className="text-ink-subtle">{tr("detail.demoPersona")}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center gap-3">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-64" />
            </div>
          </div>
        )}
        <div className="flex shrink-0 items-center gap-1.5">
          {perms.fhir && d && (
            <CButton icon={<FileJson />} onClick={() => setFhirOpen(true)}>
              {tr("detail.fhir")}
            </CButton>
          )}
          {panel && (
            <>
              <Link
                href={`/clinic/m/${motherId}`}
                className="grid size-7 place-items-center rounded-[7px] text-ink-subtle hover:bg-ink/[0.06] hover:text-ink"
                aria-label={tr("detail.openFull")}
                title={tr("detail.openFull")}
              >
                <Maximize2 className="size-3.5" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="grid size-7 place-items-center rounded-[7px] text-ink-subtle hover:bg-ink/[0.06] hover:text-ink"
                aria-label={tr("detail.close")}
                title={`${tr("detail.close")} (Esc)`}
              >
                <X className="size-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ---------------- body ---------------- */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {q.loading && !d ? (
          <DetailSkeleton />
        ) : q.error && !d ? (
          <div className="p-5">
            <ErrorBlock title={tr("states.loadFailed")} detail={q.error.message} onRetry={() => void q.refetch()} />
          </div>
        ) : d ? (
          <div className="flex flex-col gap-3 p-4 @3xl:p-5">
            {/* consent chips */}
            <div className="flex flex-wrap items-center gap-1" aria-label={tr("detail.consent")}>
              <span className="mr-1 text-[11px] font-medium uppercase tracking-[0.07em] text-ink-subtle">{tr("detail.consent")}</span>
              {CONSENT_KEYS.map((k) => {
                const on = !!d.consent[k];
                return (
                  <span
                    key={k}
                    className={cn(
                      "inline-flex h-5 items-center gap-1 rounded-[5px] px-1.5 text-[11px] ring-1 ring-inset",
                      on ? "text-ink-muted ring-border" : "text-ink-subtle/80 ring-border/60 line-through decoration-ink-subtle/50",
                    )}
                    title={on ? tr("detail.consentOn") : tr("detail.consentOff")}
                  >
                    {on ? <Check className="size-3 text-sage-ink" aria-hidden /> : <Minus className="size-3" aria-hidden />}
                    {tr(`consent.${k}`)}
                  </span>
                );
              })}
              {d.consent.version && <span className="ml-1 font-mono text-[10.5px] text-ink-subtle">v{d.consent.version}</span>}
            </div>

            {crisis.map((a) => (
              <CrisisBanner key={a.id} alert={a} now={now} />
            ))}

            {/* action bar */}
            <div className="rounded-[10px] bg-surface p-3 ring-1 ring-border">
              <ActionBar alerts={d.alerts} focusAlertId={focusAlertId} canAct={perms.act} onDone={refetchAll} compact={panel} />
            </div>

            <div className="grid grid-cols-1 gap-3 @4xl:grid-cols-[minmax(0,1fr)_340px]">
              {/* main column */}
              <div className="flex min-w-0 flex-col gap-3">
                <Panel
                  title={tr("timeline.title")}
                  eyebrow={tr("timeline.sub", { days: model ? Math.round((model.end - model.start) / 86_400_000) + 1 : 0 })}
                  actions={
                    <CButton size="xs" variant="ghost" icon={<Table2 />} aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}>
                      {asTable ? tr("timeline.viewChart") : tr("timeline.viewTable")}
                    </CButton>
                  }
                  bodyClassName="p-3 pt-2"
                >
                  {drift.loading && !drift.data ? (
                    <SkeletonChart height={420} />
                  ) : model ? (
                    asTable ? (
                      <TimelineTable model={model} />
                    ) : (
                      <Timeline model={model} height={panel ? 52 : 60} />
                    )
                  ) : (
                    <p className="py-8 text-center text-[12.5px] text-ink-muted">{tr("timeline.none")}</p>
                  )}
                </Panel>
                <EpdsBreakdown epds={d.epds} />
                {!panel && <ActivityTimeline alerts={d.alerts} audit={audit.data} loading={audit.loading} />}
              </div>

              {/* side column */}
              <div className="flex min-w-0 flex-col gap-3">
                <RiskCard score={latest} prev={prev} />
                <WhyFlagged explanations={latest?.explanations ?? []} triggerLines={triggerLines} />
                <Evidence snippets={d.snippets} consented={!!d.consent.shareSnippets} />
                {panel && <ActivityTimeline alerts={d.alerts} audit={audit.data} loading={audit.loading} />}
              </div>
            </div>
            <p className="pb-6 pt-1 text-center text-[11px] text-ink-subtle">{tr("detail.footer")}</p>
          </div>
        ) : null}
      </div>
      {d && perms.fhir && <FhirSheet motherId={motherId} open={fhirOpen} onOpenChange={setFhirOpen} />}
    </div>
  );
}

function Dot() {
  return <span aria-hidden className="size-[3px] rounded-full bg-ink-subtle/70" />;
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-5" aria-busy>
      <LoadingAnnouncer label="Loading mother" />
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-[74px] w-full rounded-[10px]" />
      <div className="grid grid-cols-1 gap-3 @4xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-3">
          <div className="rounded-[10px] bg-surface p-3 ring-1 ring-border">
            <Skeleton className="mb-3 h-3 w-40" />
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 border-t border-border/60 py-2 first:border-t-0">
                <Skeleton className="h-8 w-[110px]" />
                <Skeleton className="h-10 flex-1" />
              </div>
            ))}
          </div>
          <Skeleton className="h-44 rounded-[10px]" />
        </div>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-52 rounded-[10px]" />
          <Skeleton className="h-64 rounded-[10px]" />
        </div>
      </div>
    </div>
  );
}
