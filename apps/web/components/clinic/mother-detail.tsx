"use client";
import { CarePlan } from "./care-plan";

import { Check, ChevronRight, FileJson, Maximize2, Minus, X } from "lucide-react";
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
import { CButton, ErrorBlock } from "./primitives";
import { NotForRole, useConsole } from "./shell";
import { buildTimeline } from "./timeline";
import { TrendChart } from "./trend";

const CONSENT_KEYS = ["questionnaire", "textJournal", "voiceFeatures", "wearable", "shareSnippets", "trustedContact", "transcripts", "research"] as const;

/**
 * Mother detail — full page (/clinic/m/[id]) or right-side panel in the queue.
 * One column, top to bottom: who she is → risk tier → one trend (signal switcher)
 * → why flagged → actions → Details (consent, EPDS, evidence, audit, FHIR).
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

  // Fewer than 10 check-ins: the personal baseline is not meaningful yet, so say so instead of drawing a near-empty chart.
  const baselineForming = (q.data?.checkIns.length ?? 0) < 10;

  if (q.error && isForbidden(q.error)) return <NotForRole />;

  const panel = variant === "panel";
  const d = q.data;
  const latest = d?.scores.at(-1) ?? null;
  const prev = d && d.scores.length > 1 ? d.scores.at(-2)! : null;
  const crisis = d?.alerts.filter((a) => a.kind === "hard_crisis" && isActive(a.status)) ?? [];
  const activeAlerts = d?.alerts.filter((a) => isActive(a.status)) ?? [];
  const weeks = d ? Math.max(0, Math.floor((now - new Date(d.deliveryDate).getTime()) / (7 * 86_400_000))) : 0;
  const triggerLines = activeAlerts.filter((a) => a.kind !== "hard_crisis").map((a) => triggerSummary(a, t));

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="mother-detail">
      {/* ---------------- header ---------------- */}
      <div className="flex min-h-[60px] shrink-0 items-center gap-3 border-b border-border px-5">
        {d ? (
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em]">{d.name ?? tr("detail.unnamed")}</h1>
              <span className="truncate font-mono text-[12px] text-ink-subtle">{d.pseudoId}</span>
            </div>
            <p className="text-[12px] text-ink-muted">
              {tr("detail.weeksPp", { n: weeks })} · {LOCALE_LABEL[d.locale] ?? d.locale}
            </p>
          </div>
        ) : q.loading ? (
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
        ) : (
          <div className="flex-1" />
        )}
        {panel && (
          <div className="flex shrink-0 items-center gap-1">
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
          </div>
        )}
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
          <div className={cn("mx-auto flex w-full flex-col gap-8 px-5 py-6", !panel && "max-w-[820px]")}>
            {crisis.map((a) => (
              <CrisisBanner key={a.id} alert={a} now={now} />
            ))}

            <RiskCard score={latest} prev={prev} />

            <Section title={tr("trend.title")}>
              {drift.loading && !drift.data ? (
                <SkeletonChart height={220} />
              ) : model && !baselineForming ? (
                <TrendChart model={model} height={panel ? 180 : 220} />
              ) : (
                <div className="rounded-[var(--mm-radius-lg)] border border-dashed border-border-strong/60 bg-surface px-5 py-7 text-center" data-testid="baseline-forming">
                  <p className="text-[14px] font-semibold text-ink">{tr("timeline.forming")}</p>
                  <p className="mx-auto mt-1 max-w-[46ch] text-[13px] text-ink-muted">{tr("timeline.formingBody")}</p>
                </div>
              )}
            </Section>

            <WhyFlagged explanations={latest?.explanations ?? []} triggerLines={triggerLines} />

            <Section title={tr("detail.actions")}>
              <ActionBar alerts={d.alerts} focusAlertId={focusAlertId} canAct={perms.act} onDone={refetchAll} compact={panel} />
            </Section>

            <Section title="Care plan">
              <CarePlan motherId={motherId} alertId={focusAlertId} canAct={perms.act} />
            </Section>

            {/* ---- everything else, one disclosure, collapsed by default ---- */}
            <details className="group border-t border-border pt-4" data-testid="details">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <ChevronRight aria-hidden className="size-4 text-ink-subtle transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none" />
                {tr("detail.details")}
                <span className="font-normal text-[12px] text-ink-subtle">{tr("detail.detailsSub")}</span>
              </summary>
              <div className="mt-6 flex flex-col gap-8">
                <Section title={tr("detail.consent")}>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1.5" aria-label={tr("detail.consent")}>
                    {CONSENT_KEYS.map((k) => {
                      const on = !!d.consent[k];
                      return (
                        <li
                          key={k}
                          className={cn("inline-flex items-center gap-1 text-[12px]", on ? "text-ink-muted" : "text-ink-subtle line-through")}
                          title={on ? tr("detail.consentOn") : tr("detail.consentOff")}
                        >
                          {on ? <Check className="size-3" aria-hidden /> : <Minus className="size-3" aria-hidden />}
                          {tr(`consent.${k}`)}
                        </li>
                      );
                    })}
                    {d.consent.version && <li className="font-mono text-[12px] text-ink-subtle">v{d.consent.version}</li>}
                  </ul>
                </Section>
                <EpdsBreakdown epds={d.epds} />
                <Evidence snippets={d.snippets} consented={!!d.consent.shareSnippets} />
                <ActivityTimeline alerts={d.alerts} audit={audit.data} loading={audit.loading} />
                {perms.fhir && (
                  <Section title={tr("detail.fhir")}>
                    <CButton icon={<FileJson />} onClick={() => setFhirOpen(true)}>
                      {tr("detail.fhirOpen")}
                    </CButton>
                  </Section>
                )}
              </div>
            </details>
            <p className="pb-4 text-[12px] text-ink-subtle">{tr("detail.footer")}</p>
          </div>
        ) : null}
      </div>
      {d && perms.fhir && <FhirSheet motherId={motherId} open={fhirOpen} onOpenChange={setFhirOpen} />}
    </div>
  );
}

export function Section({ title, aside, children }: { title: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <h2 className="text-[13px] font-semibold text-ink">{title}</h2>
        {aside && <span className="text-[12px] text-ink-subtle">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-8 px-5 py-6" aria-busy>
      <LoadingAnnouncer label="Loading mother" />
      <Skeleton className="h-24 w-full rounded-[10px]" />
      <Skeleton className="h-56 w-full rounded-[10px]" />
      <Skeleton className="h-32 w-full rounded-[10px]" />
    </div>
  );
}
