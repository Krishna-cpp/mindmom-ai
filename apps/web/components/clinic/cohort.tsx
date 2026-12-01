"use client";

import type { AlertKind, RiskTier } from "@mindmom/shared";
import { BarChart3, FlaskConical, Scale, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "../ui/cn";
import { EmptyState } from "../ui/empty-state";
import { Skeleton } from "../ui/skeleton";
import { useApi } from "./api";
import { KIND_ORDER, LOCALE_LABEL, TIER_FILL, fmtDate } from "./format";
import { ErrorBlock, KindGlyph, Label, Panel } from "./primitives";
import { PageHeader, useConsole } from "./shell";

/* Shapes from services/ml eval (apps/web/data/demo/*.json). Every read is optional. */
interface Group {
  group: string;
  n: number;
  positives?: number;
  sensitivity: number;
  specificity: number;
  sensGapPts?: number;
  specGapPts?: number;
}
interface Attr {
  groups: Group[];
  maxSensGapPts?: number;
  maxSpecGapPts?: number;
  flagged?: boolean;
}
interface Fairness {
  modelVersion?: string;
  unit?: string;
  note?: string;
  overall?: { sensitivity: number; specificity: number };
  byAttribute?: Record<string, Attr>;
}
interface EvalRow {
  n?: number;
  prevalence?: number;
  auroc?: number;
  auprc?: number;
  brier?: number;
  sensitivity?: number;
  specificity?: number;
  ppv?: number;
  npv?: number;
}
interface Metrics {
  modelVersion?: string;
  created_at?: string;
  disclaimer?: string;
  cohort?: { mothers?: number; days?: number; epds13_rule_vs_episode?: { sensitivity: number; specificity: number } };
  test?: Record<string, EvalRow>;
  ablation?: Array<EvalRow & { model: string; n_features?: number; pre_detection_auroc?: number }>;
  lead_time?: { gradual_decline?: { model_elevated?: { n_mothers_with_epds13?: number; median_days?: number; iqr_days?: [number, number]; pct_flagged_earlier?: number } } };
  false_alarms?: { non_episode_mothers_ever_elevated_days14_84?: number; non_episode_mothers_ever_drift_flag?: number };
}
interface DemoGet {
  metrics: Metrics | null;
  fairness: Fairness | null;
  cohortSize: number;
}

const GAP_LIMIT = 5; // percentage points
const pct1 = (x?: number) => (x == null ? "—" : `${(x * 100).toFixed(1)}%`);
const dec = (x?: number, d = 3) => (x == null ? "—" : x.toFixed(d));

export function CohortView() {
  const tr = useTranslations("clinic.cohort");
  const tc = useTranslations("clinic");
  const demo = useApi<DemoGet>("/api/demo", { allowForbidden: true });
  const { roster, alerts, perms } = useConsole();

  /* live tier distribution: latest score per enrolled mother */
  const tiers = React.useMemo(() => {
    const c: Record<RiskTier | "none", number> = { low: 0, watch: 0, elevated: 0, urgent: 0, none: 0 };
    for (const m of roster.data?.mothers ?? []) c[m.latestScore?.tier ?? "none"] += 1;
    return c;
  }, [roster.data]);
  const totalMothers = roster.data?.mothers.length ?? 0;

  /* alerts over time (by day, stacked by kind) */
  const series = React.useMemo(() => {
    const days = 14;
    const end = new Date();
    const rows: Array<Record<string, number | string>> = [];
    const idx = new Map<string, Record<string, number | string>>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(end.getTime() - i * 86_400_000);
      const key = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      const r: Record<string, number | string> = { key, label: fmtDate(d), hard_crisis: 0, elevated: 0, drift: 0, watch: 0 };
      rows.push(r);
      idx.set(key, r);
    }
    for (const a of alerts.data?.alerts ?? []) {
      const r = idx.get(new Date(a.createdAt).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
      if (r) r[a.kind] = (r[a.kind] as number) + 1;
    }
    return rows;
  }, [alerts.data]);
  const alertTotal = (alerts.data?.alerts ?? []).length;

  const m = demo.data?.metrics ?? null;
  const f = demo.data?.fairness ?? null;
  const lgb = m?.test?.lightgbm;
  const lead = m?.lead_time?.gradual_decline?.model_elevated;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title={tr("title")}
        subtitle={tr("subtitle")}
        actions={
          <span className="inline-flex h-6 items-center gap-1.5 rounded-[6px] bg-honey-soft px-2 text-[11.5px] font-medium text-honey-ink ring-1 ring-inset ring-honey-ink/25">
            <FlaskConical className="size-3.5" aria-hidden />
            {tr("syntheticBadge")}
          </span>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-3 p-5">
          {/* ---------------- live cohort ---------------- */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Panel title={tr("tierTitle")} eyebrow={tr("tierSub", { n: totalMothers })}>
              {!perms.mothers ? (
                <p className="text-[12.5px] text-ink-muted">{tr("tierNoAccess")}</p>
              ) : roster.loading && !roster.data ? (
                <Skeleton className="h-[148px]" />
              ) : totalMothers === 0 ? (
                <p className="text-[12.5px] text-ink-muted">{tr("tierEmpty")}</p>
              ) : (
                <TierDistribution counts={tiers} total={totalMothers} />
              )}
            </Panel>
            <Panel title={tr("alertsTitle")} eyebrow={tr("alertsSub", { n: alertTotal })}>
              {!perms.queue ? (
                <p className="text-[12.5px] text-ink-muted">{tr("tierNoAccess")}</p>
              ) : alerts.loading && !alerts.data ? (
                <Skeleton className="h-[148px]" />
              ) : (
                <AlertsOverTime rows={series} />
              )}
            </Panel>
          </div>

          {/* ---------------- model eval ---------------- */}
          {demo.loading && !demo.data ? (
            <Skeleton className="h-[220px] rounded-[10px]" />
          ) : demo.error ? (
            <ErrorBlock title={tr("demoFailed")} detail={demo.error.message} onRetry={() => void demo.refetch()} />
          ) : (
            <>
              <Panel
                title={tr("evalTitle")}
                eyebrow={m ? tr("evalSub", { v: m.modelVersion ?? "?", n: lgb?.n ?? 0 }) : undefined}
              >
                {!m || !lgb ? (
                  <EmptyState
                    className="py-8 [&_h3]:font-sans [&_h3]:text-[14px] [&_h3]:font-semibold"
                    visual={<BarChart3 />}
                    title={tr("evalEmpty")}
                    description={tr("evalEmptyBody")}
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                      <Stat label="AUROC" value={dec(lgb.auroc)} />
                      <Stat label="AUPRC" value={dec(lgb.auprc)} />
                      <Stat label={tr("sens")} value={pct1(lgb.sensitivity)} />
                      <Stat label={tr("spec")} value={pct1(lgb.specificity)} />
                      <Stat label="PPV" value={pct1(lgb.ppv)} sub={tr("prevalence", { p: pct1(lgb.prevalence) })} />
                      <Stat label="Brier" value={dec(lgb.brier)} sub={tr("lowerBetter")} />
                    </div>
                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 md:grid-cols-3">
                      {lead?.median_days != null && (
                        <Callout title={tr("leadTitle")} value={tr("leadValue", { d: lead.median_days })}>
                          {tr("leadBody", {
                            n: lead.n_mothers_with_epds13 ?? 0,
                            lo: lead.iqr_days?.[0] ?? "—",
                            hi: lead.iqr_days?.[1] ?? "—",
                            pct: lead.pct_flagged_earlier != null ? Math.round(lead.pct_flagged_earlier * 100) : "—",
                          })}
                        </Callout>
                      )}
                      {m.false_alarms?.non_episode_mothers_ever_elevated_days14_84 != null && (
                        <Callout title={tr("faTitle")} value={pct1(m.false_alarms.non_episode_mothers_ever_elevated_days14_84)} warn>
                          {tr("faBody")}
                        </Callout>
                      )}
                      {m.cohort?.epds13_rule_vs_episode && (
                        <Callout
                          title={tr("ruleTitle")}
                          value={`${pct1(m.cohort.epds13_rule_vs_episode.sensitivity)} / ${pct1(m.cohort.epds13_rule_vs_episode.specificity)}`}
                        >
                          {tr("ruleBody")}
                        </Callout>
                      )}
                    </div>
                  </>
                )}
              </Panel>

              <Panel
                title={tr("fairTitle")}
                eyebrow={f ? tr("fairSub", { limit: GAP_LIMIT }) : undefined}
                actions={<Scale className="size-3.5 text-ink-subtle" aria-hidden />}
              >
                {!f?.byAttribute ? (
                  <EmptyState
                    className="py-8 [&_h3]:font-sans [&_h3]:text-[14px] [&_h3]:font-semibold"
                    visual={<Scale />}
                    title={tr("fairEmpty")}
                    description={tr("fairEmptyBody")}
                  />
                ) : (
                  <FairnessMonitor f={f} />
                )}
              </Panel>

              {m?.ablation?.length ? (
                <Panel title={tr("ablationTitle")} eyebrow={tr("ablationSub")}>
                  <AblationTable rows={m.ablation} />
                </Panel>
              ) : null}

              {(m?.disclaimer || f?.unit) && (
                <p className="px-1 text-[11.5px] leading-relaxed text-ink-subtle">
                  {m?.disclaimer} {f?.unit ? `${tc("cohort.unit")}: ${f.unit}.` : ""} {f?.note}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-1 font-mono text-[22px] font-medium leading-none text-ink tabular">{value}</div>
      {sub && <div className="mt-1 text-[11px] text-ink-subtle">{sub}</div>}
    </div>
  );
}

function Callout({ title, value, children, warn }: { title: string; value: string; children: React.ReactNode; warn?: boolean }) {
  return (
    <div className="rounded-[8px] bg-surface-sunken p-3 ring-1 ring-inset ring-border">
      <Label>{title}</Label>
      <div className={cn("mt-1 font-mono text-[17px] font-medium tabular", warn ? "text-honey-ink" : "text-ink")}>{value}</div>
      <p className="mt-1 text-[11.5px] leading-[1.45] text-ink-muted">{children}</p>
    </div>
  );
}

function TierDistribution({ counts, total }: { counts: Record<RiskTier | "none", number>; total: number }) {
  const tr = useTranslations("clinic");
  const order: Array<RiskTier | "none"> = ["urgent", "elevated", "watch", "low", "none"];
  return (
    <div>
      {/* stacked bar with 2px surface gaps */}
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-[4px]" role="img" aria-label={tr("cohort.tierAria")}>
        {order.map((k) =>
          counts[k] ? (
            <div
              key={k}
              className="h-full first:rounded-l-[4px] last:rounded-r-[4px]"
              style={{ width: `${(counts[k] / total) * 100}%`, background: k === "none" ? "#3a3a44" : TIER_FILL[k] }}
              title={`${k === "none" ? tr("cohort.noScore") : tr(`tiers.${k}`)}: ${counts[k]}`}
            />
          ) : null,
        )}
      </div>
      <ul className="mt-4 flex flex-col gap-1.5">
        {order.map((k) => (
          <li key={k} className="grid grid-cols-[14px_minmax(0,1fr)_40px_48px] items-center gap-2 text-[12.5px]">
            <span aria-hidden className="size-2 rounded-full" style={{ background: k === "none" ? "#3a3a44" : TIER_FILL[k] }} />
            <span className="text-ink-muted">{k === "none" ? tr("cohort.noScore") : tr(`tiers.${k}`)}</span>
            <span className="text-right font-mono text-ink tabular">{counts[k]}</span>
            <span className="text-right font-mono text-[11.5px] text-ink-subtle tabular">{Math.round((counts[k] / total) * 100)}%</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-ink-subtle">{tr("cohort.tierFoot")}</p>
    </div>
  );
}

const KIND_FILL: Record<AlertKind, string> = {
  hard_crisis: "var(--mm-tier-urgent)",
  elevated: "var(--mm-tier-elevated)",
  drift: "var(--mm-lilac)",
  watch: "var(--mm-tier-watch)",
};

function AlertsOverTime({ rows }: { rows: Array<Record<string, number | string>> }) {
  const tr = useTranslations("clinic");
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-3 text-[11.5px] text-ink-muted">
        {KIND_ORDER.map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <KindGlyph kind={k} size={9} />
            {tr(`kindsShort.${k}`)}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: -24 }} barCategoryGap="28%">
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#8c8795", fontSize: 10.5 }} interval={1} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#8c8795", fontSize: 10.5 }} width={44} />
          <Tooltip
            cursor={{ fill: "rgba(237,234,240,0.04)" }}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <div className="rounded-[8px] bg-surface-raised px-3 py-2 text-[12px] shadow-lg ring-1 ring-border">
                  <div className="mb-1 font-medium text-ink">{label}</div>
                  {[...payload].reverse().map((p) => (
                    <div key={String(p.dataKey)} className="flex items-center justify-between gap-4 text-ink-muted">
                      <span>{tr(`kindsShort.${String(p.dataKey)}`)}</span>
                      <span className="font-mono text-ink tabular">{String(p.value)}</span>
                    </div>
                  ))}
                </div>
              ) : null
            }
          />
          {(["watch", "drift", "elevated", "hard_crisis"] as AlertKind[]).map((k, i, arr) => (
            <Bar
              key={k}
              dataKey={k}
              stackId="a"
              fill={KIND_FILL[k]}
              maxBarSize={22}
              stroke="#15151b"
              strokeWidth={1}
              radius={i === arr.length - 1 ? [4, 4, 0, 0] : 0}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <p className="mt-1 text-[11px] text-ink-subtle">{tr("cohort.alertsFoot")}</p>
    </div>
  );
}

const ATTR_ORDER = ["language", "ageBand", "setting", "literacy"];

function FairnessMonitor({ f }: { f: Fairness }) {
  const tr = useTranslations("clinic.cohort");
  const attrs = ATTR_ORDER.filter((a) => f.byAttribute?.[a]).concat(Object.keys(f.byAttribute ?? {}).filter((a) => !ATTR_ORDER.includes(a)));
  const overall = f.overall;
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {attrs.map((key) => {
        const a = f.byAttribute![key]!;
        const sensGap = a.maxSensGapPts ?? gap(a.groups.map((g) => g.sensitivity));
        const specGap = a.maxSpecGapPts ?? gap(a.groups.map((g) => g.specificity));
        const flagged = a.flagged ?? (sensGap > GAP_LIMIT || specGap > GAP_LIMIT);
        return (
          <div key={key} className={cn("rounded-[8px] p-3 ring-1 ring-inset", flagged ? "bg-honey-soft/40 ring-honey-ink/30" : "bg-surface-sunken ring-border")}>
            <div className="mb-2 flex items-center gap-2">
              <h3 className="text-[12.5px] font-semibold text-ink">{tr(`attr.${key}`)}</h3>
              <span className="font-mono text-[11px] text-ink-subtle">
                Δsens {sensGap.toFixed(1)} · Δspec {specGap.toFixed(1)} {tr("pts")}
              </span>
              {flagged ? (
                <span className="ml-auto inline-flex h-5 items-center gap-1 rounded-[5px] bg-honey-soft px-1.5 text-[11px] font-medium text-honey-ink ring-1 ring-inset ring-honey-ink/30" data-testid={`fair-flag-${key}`}>
                  <TriangleAlert className="size-3" aria-hidden />
                  {tr("gapFlag", { limit: GAP_LIMIT })}
                </span>
              ) : (
                <span className="ml-auto text-[11px] text-sage-ink">{tr("withinLimit")}</span>
              )}
            </div>
            <table className="w-full text-[12px]">
              <thead className="text-[10.5px] uppercase tracking-[0.06em] text-ink-subtle">
                <tr>
                  <th className="py-1 text-left font-medium">{tr("group")}</th>
                  <th className="py-1 text-right font-medium">n</th>
                  <th className="w-[38%] py-1 pl-3 text-left font-medium">{tr("sens")}</th>
                  <th className="w-[24%] py-1 pl-3 text-left font-medium">{tr("spec")}</th>
                </tr>
              </thead>
              <tbody>
                {a.groups.map((g) => {
                  const sOut = Math.abs(g.sensGapPts ?? 0) > GAP_LIMIT / 2 + 0.5;
                  return (
                    <tr key={g.group} className="border-t border-border/50">
                      <td className="py-1.5 text-ink-muted">{LOCALE_LABEL[g.group] && key === "language" ? `${LOCALE_LABEL[g.group]}` : g.group}</td>
                      <td className="py-1.5 text-right font-mono text-ink-subtle tabular">{g.n.toLocaleString("en-IN")}</td>
                      <td className="py-1.5 pl-3">
                        <DotScale value={g.sensitivity} overall={overall?.sensitivity} highlight={sOut} />
                      </td>
                      <td className="py-1.5 pl-3 font-mono text-ink-muted tabular">{pct1(g.specificity)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

/** Sensitivity dot on an 80–100% scale with the overall value as a hairline. */
function DotScale({ value, overall, highlight }: { value: number; overall?: number; highlight?: boolean }) {
  const lo = 0.8;
  const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - lo) / (1 - lo)) * 100))}%`;
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-3 flex-1">
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border" />
        {overall != null && <div className="absolute top-0 h-3 w-px bg-ink-subtle" style={{ left: pos(overall) }} title="overall" />}
        <div
          className={cn("absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface-sunken", highlight ? "bg-honey-ink" : "bg-[#338ced]")}
          style={{ left: pos(value) }}
        />
      </div>
      <span className="w-12 text-right font-mono text-ink tabular">{pct1(value)}</span>
    </div>
  );
}

function gap(xs: number[]) {
  return xs.length ? (Math.max(...xs) - Math.min(...xs)) * 100 : 0;
}

function AblationTable({ rows }: { rows: NonNullable<Metrics["ablation"]> }) {
  const tr = useTranslations("clinic.cohort");
  const best = Math.max(...rows.map((r) => r.auroc ?? 0));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[12.5px]">
        <thead className="text-[10.5px] uppercase tracking-[0.06em] text-ink-subtle">
          <tr className="border-b border-border">
            <th className="py-2 text-left font-medium">{tr("features")}</th>
            <th className="py-2 text-right font-medium">#</th>
            <th className="py-2 text-right font-medium">AUROC</th>
            <th className="py-2 text-right font-medium">AUPRC</th>
            <th className="py-2 text-right font-medium">{tr("sens")}</th>
            <th className="py-2 text-right font-medium">{tr("spec")}</th>
            <th className="py-2 text-right font-medium">PPV</th>
            <th className="py-2 text-right font-medium">Brier</th>
            <th className="py-2 text-right font-medium">{tr("preDetection")}</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular">
          {rows.map((r) => (
            <tr key={r.model} className="border-b border-border/50">
              <td className="py-2 font-sans text-ink">{r.model}</td>
              <td className="py-2 text-right text-ink-subtle">{r.n_features ?? "—"}</td>
              <td className={cn("py-2 text-right", r.auroc === best ? "text-sage-ink" : "text-ink")}>{dec(r.auroc)}</td>
              <td className="py-2 text-right text-ink-muted">{dec(r.auprc)}</td>
              <td className="py-2 text-right text-ink-muted">{pct1(r.sensitivity)}</td>
              <td className="py-2 text-right text-ink-muted">{pct1(r.specificity)}</td>
              <td className="py-2 text-right text-ink-muted">{pct1(r.ppv)}</td>
              <td className="py-2 text-right text-ink-muted">{dec(r.brier)}</td>
              <td className="py-2 text-right text-ink-muted">{dec(r.pre_detection_auroc)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
