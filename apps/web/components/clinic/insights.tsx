"use client";

import { ArrowDownRight, ArrowUpRight, FlaskConical, OctagonAlert, Quote } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "../ui/cn";
import type { Epds, Explanation, MotherAlert, Score } from "./api";
import { TIER_FILL, TIER_TONE, ago, fmtDate, fmtDateTime, patternLabel, pctNum, signalLabel, triggerSummary, type T } from "./format";
import { Label, Panel } from "./primitives";

/* ---------------------------------------------------------------------------
   Crisis pathway banner — deterministic safety flags (EPDS item 10, crisis
   language, help button). Always shown ABOVE and apart from the model tier.
   --------------------------------------------------------------------------- */
export function CrisisBanner({ alert, now }: { alert: MotherAlert; now: number }) {
  const t = useTranslations("clinic") as unknown as T;
  const tr = useTranslations("clinic");
  const tri = alert.trigger ?? {};
  const events = [{ at: alert.createdAt, ...tri }, ...(tri.repeats ?? [])];
  return (
    <div
      role="alert"
      data-testid="crisis-banner"
      className="relative overflow-hidden rounded-[10px] bg-tier-urgent-soft p-4 ring-1 ring-inset ring-tier-urgent/40"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-tier-urgent/15 text-tier-urgent ring-1 ring-inset ring-tier-urgent/40">
          <OctagonAlert className="size-4.5" strokeWidth={2.2} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h3 className="text-[13.5px] font-semibold text-tier-urgent">{tr("crisis.title")}</h3>
            <span className="text-[12px] text-ink-muted">
              {tr("crisis.raised", { ago: ago(alert.createdAt, now) })} · {tr(`status.${alert.status}`)}
            </span>
          </div>
          <p className="mt-0.5 text-[12.5px] text-ink">{tr("crisis.body")}</p>
          <ul className="mt-2.5 flex flex-col gap-1">
            {events.slice(-4).map((e, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
                <span className="font-mono text-[11px] text-ink-subtle tabular">{fmtDateTime(e.at)}</span>
                <span className="font-medium text-ink">{triggerSummary({ kind: "hard_crisis", trigger: e }, t)}</span>
                {(e.firedBy ?? []).map((d) => (
                  <span key={d} className="rounded-[4px] px-1.5 text-[10.5px] text-ink-muted ring-1 ring-inset ring-border-strong/50">
                    {tr(`detectors.${d}`)}
                  </span>
                ))}
                {(e.matches ?? [])
                  .filter((m) => !m.startsWith("epds."))
                  .map((m) => (
                    <span key={m} className="font-mono text-[10.5px] text-ink-subtle">
                      {patternLabel(m)}
                    </span>
                  ))}
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-[11.5px] text-ink-subtle">{tr("crisis.note")}</p>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Risk tier card — calibrated probability + confidence band. Model output,
   never a clinical determination.
   --------------------------------------------------------------------------- */
export function RiskCard({ score, prev }: { score: Score | null; prev: Score | null }) {
  const tr = useTranslations("clinic");
  if (!score) {
    return (
      <Panel title={tr("risk.title")}>
        <p className="text-[12.5px] text-ink-muted">{tr("risk.none")}</p>
        <p className="mt-2 text-[11.5px] text-ink-subtle">{tr("risk.noneBody")}</p>
      </Panel>
    );
  }
  const p = pctNum(score.probability);
  const lo = pctNum(score.ciLow);
  const hi = pctNum(score.ciHigh);
  const delta = prev ? p - pctNum(prev.probability) : null;
  return (
    <Panel
      title={tr("risk.title")}
      eyebrow={tr("risk.asOf", { date: fmtDate(score.at) })}
      bodyClassName="p-4 pt-3.5"
      actions={
        <span className={cn("inline-flex items-center gap-1.5 text-[12px] font-semibold", TIER_TONE[score.tier])}>
          <span aria-hidden className="size-2 rounded-full bg-current" />
          {tr(`tiers.${score.tier}`)}
        </span>
      }
    >
      <div className="flex items-end gap-3">
        <div className="font-mono text-[34px] font-medium leading-none tracking-[-0.02em] text-ink tabular" data-testid="risk-probability">
          {p}
          <span className="text-[18px] text-ink-muted">%</span>
        </div>
        <div className="pb-1 text-[12px] leading-tight text-ink-muted">
          <div>{tr("risk.calibrated")}</div>
          <div className="font-mono text-ink-subtle tabular">
            {tr("risk.band", { lo, hi })}
            {delta != null && delta !== 0 && (
              <span className={cn("ml-2", delta > 0 ? "text-tier-elevated" : "text-tier-low")}>
                {delta > 0 ? "+" : ""}
                {delta} {tr("risk.pts")}
              </span>
            )}
          </div>
        </div>
      </div>
      {/* probability scale with CI band */}
      <div className="relative mt-4 h-6" aria-hidden>
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-surface-sunken ring-1 ring-inset ring-border" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full opacity-45"
          style={{ left: `${lo}%`, width: `${Math.max(1, hi - lo)}%`, background: TIER_FILL[score.tier] }}
        />
        <div
          className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface"
          style={{ left: `${p}%`, background: TIER_FILL[score.tier] }}
        />
        <div className="absolute inset-x-0 -bottom-1.5 flex justify-between font-mono text-[10px] text-ink-subtle">
          <span>0</span>
          <span>50</span>
          <span>100</span>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1 text-[11.5px]">
        <dt className="text-ink-subtle">{tr("risk.model")}</dt>
        <dd className="text-right font-mono text-ink-muted">v{score.modelVersion}</dd>
        <dt className="text-ink-subtle">{tr("risk.drift")}</dt>
        <dd className={cn("text-right", score.drift?.drifting ? "text-lilac-ink" : "text-ink-muted")}>
          {score.drift?.drifting ? tr("risk.drifting") : tr("risk.stable")}
          {score.drift?.baselineDays ? ` · ${tr("risk.baselineDays", { n: score.drift.baselineDays })}` : ""}
        </dd>
      </dl>
      <p className="mt-3 flex gap-1.5 rounded-[7px] bg-surface-sunken px-2.5 py-2 text-[11.5px] leading-[1.45] text-ink-muted ring-1 ring-inset ring-border">
        <FlaskConical className="mt-px size-3.5 shrink-0 text-ink-subtle" aria-hidden />
        {tr("risk.disclaimer")}
      </p>
    </Panel>
  );
}

/* ---------------------------------------------------------------------------
   Why flagged — plain-language explanations, direction + weight bars.
   --------------------------------------------------------------------------- */
export function WhyFlagged({ explanations, triggerLines }: { explanations: Explanation[]; triggerLines: string[] }) {
  const tr = useTranslations("clinic");
  const top = [...explanations].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, 5);
  const max = Math.max(0.0001, ...top.map((e) => Math.abs(e.weight)));
  return (
    <Panel title={tr("why")} eyebrow={tr("whyPanel.sub")}>
      {triggerLines.length > 0 && (
        <ul className="mb-3 flex flex-col gap-1">
          {triggerLines.map((l) => (
            <li key={l} className="text-[12.5px] font-medium text-ink">
              {l}
            </li>
          ))}
        </ul>
      )}
      {top.length === 0 ? (
        <p className="text-[12.5px] text-ink-muted">{tr("whyPanel.none")}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {top.map((e, i) => {
            const raises = e.direction === "raises";
            return (
              <li key={i} className="grid grid-cols-[18px_minmax(0,1fr)] gap-x-2">
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 grid size-[18px] place-items-center rounded-[5px]",
                    raises ? "bg-accent-soft text-accent-soft-ink" : "bg-sage-soft text-sage-ink",
                  )}
                >
                  {raises ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] leading-[1.45] text-ink">{e.text}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-sunken">
                      <div
                        className={cn("h-full rounded-full", raises ? "bg-accent" : "bg-sage")}
                        style={{ width: `${(Math.abs(e.weight) / max) * 100}%` }}
                      />
                    </div>
                    <span className="w-[120px] shrink-0 truncate text-right text-[10.5px] text-ink-subtle">
                      {tr(raises ? "whyPanel.raises" : "whyPanel.lowers")} · {signalLabel(e.signal)}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <p className="mt-3 text-[11px] text-ink-subtle">{tr("whyPanel.foot")}</p>
    </Panel>
  );
}

/* ---------------------------------------------------------------------------
   Consented evidence snippets
   --------------------------------------------------------------------------- */
export function Evidence({ snippets, consented }: { snippets: Array<{ id: string; at: string; text: string | null }>; consented: boolean }) {
  const tr = useTranslations("clinic");
  return (
    <Panel title={tr("evidence.title")} eyebrow={consented ? tr("evidence.consented") : undefined}>
      {!consented ? (
        <p className="text-[12.5px] text-ink-muted">{tr("evidence.notConsented")}</p>
      ) : snippets.length === 0 ? (
        <p className="text-[12.5px] text-ink-muted">{tr("evidence.none")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {snippets.slice(0, 5).map((s) => (
            <li key={s.id} className="relative rounded-[8px] bg-surface-sunken px-3 py-2.5 ring-1 ring-inset ring-border">
              <Quote className="absolute right-2.5 top-2.5 size-3 text-ink-subtle/60" aria-hidden />
              <blockquote className="pr-5 text-[12.5px] italic leading-[1.5] text-ink">“{s.text ?? tr("evidence.unreadable")}”</blockquote>
              <div className="mt-1 font-mono text-[10.5px] text-ink-subtle">{fmtDate(s.at, { weekday: "short", day: "numeric", month: "short" })}</div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ---------------------------------------------------------------------------
   EPDS item breakdown — one heat row per week. Items 3–5 (anxiety subscale)
   bracketed, item 10 (self-harm thoughts) emphasised.
   --------------------------------------------------------------------------- */
const HEAT = ["bg-surface-sunken", "bg-[#f0a07e33]", "bg-[#f0a07e77]", "bg-[#f0a07ecc]"];

export function EpdsBreakdown({ epds }: { epds: Epds[] }) {
  const tr = useTranslations("clinic");
  const weeks = epds.slice(-10);
  return (
    <Panel
      title={tr("epdsPanel.title")}
      eyebrow={tr("epdsPanel.sub", { n: epds.length })}
      actions={
        <span className="hidden items-center gap-1.5 text-[10.5px] text-ink-subtle sm:flex" aria-hidden>
          0{HEAT.map((h, i) => <span key={i} className={cn("size-2.5 rounded-[3px] ring-1 ring-inset ring-border", h)} />)}3
        </span>
      }
    >
      {weeks.length === 0 ? (
        <p className="text-[12.5px] text-ink-muted">{tr("epdsPanel.none")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1 text-[12px]">
            <thead>
              <tr className="text-[10.5px] text-ink-subtle">
                <th className="pr-3 text-left font-medium">{tr("epdsPanel.week")}</th>
                {Array.from({ length: 10 }, (_, i) => (
                  <th
                    key={i}
                    className={cn(
                      "w-7 text-center font-mono font-medium",
                      i >= 2 && i <= 4 && "text-honey-ink",
                      i === 9 && "text-tier-urgent",
                    )}
                    title={tr(`epdsPanel.items.${i + 1}`)}
                  >
                    {i + 1}
                  </th>
                ))}
                <th className="pl-3 text-right font-medium">{tr("epdsPanel.total")}</th>
                <th className="pl-3 text-right font-medium">{tr("epdsPanel.anx")}</th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.at}>
                  <td className="whitespace-nowrap pr-3 font-mono text-[11px] text-ink-muted tabular">
                    {fmtDate(w.at)}
                    {!w.translationValidated && (
                      <span className="ml-1 text-[10px] text-honey-ink" title={tr("epdsPanel.unvalidated")}>
                        *
                      </span>
                    )}
                  </td>
                  {w.items.map((v, i) => {
                    const anx = i >= 2 && i <= 4;
                    const i10 = i === 9;
                    return (
                      <td key={i} className={cn("p-0", anx && "bg-honey-soft/60 first:rounded-l", i === 2 && "rounded-l-[5px]", i === 4 && "rounded-r-[5px]")}>
                        <div
                          className={cn(
                            "mx-auto grid h-6 w-6 place-items-center rounded-[5px] font-mono text-[10.5px] tabular",
                            i10 && v > 0 ? "bg-tier-urgent text-[#1c0f0a] font-semibold ring-2 ring-tier-urgent/40" : HEAT[v] ?? HEAT[0],
                            !i10 && v >= 2 ? "text-[#1c0f0a]" : !(i10 && v > 0) && "text-ink-muted",
                            i10 && v === 0 && "ring-1 ring-inset ring-tier-urgent/25",
                          )}
                          title={`${tr(`epdsPanel.items.${i + 1}`)}: ${v}`}
                        >
                          {v}
                        </div>
                      </td>
                    );
                  })}
                  <td className={cn("pl-3 text-right font-mono font-medium tabular", w.total >= 13 ? "text-tier-elevated" : w.total >= 10 ? "text-tier-watch" : "text-ink")}>
                    {w.total}
                  </td>
                  <td className={cn("pl-3 text-right font-mono tabular", w.anxietySub >= 6 ? "text-honey-ink" : "text-ink-muted")}>{w.anxietySub}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-subtle">
            <span>
              <span className="mr-1 inline-block size-2 rounded-[2px] bg-honey-soft ring-1 ring-honey-ink/40" />
              {tr("epdsPanel.anxLegend")}
            </span>
            <span>
              <span className="mr-1 inline-block size-2 rounded-[2px] bg-tier-urgent" />
              {tr("epdsPanel.item10Legend")}
            </span>
            {weeks.some((w) => !w.translationValidated) && <span>* {tr("epdsPanel.unvalidated")}</span>}
          </div>
        </div>
      )}
    </Panel>
  );
}

export function StatBlock({ label, value, sub, className }: { label: string; value: React.ReactNode; sub?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <Label>{label}</Label>
      <div className="mt-1 font-mono text-[20px] font-medium leading-tight text-ink tabular">{value}</div>
      {sub && <div className="mt-0.5 truncate text-[11.5px] text-ink-subtle">{sub}</div>}
    </div>
  );
}
