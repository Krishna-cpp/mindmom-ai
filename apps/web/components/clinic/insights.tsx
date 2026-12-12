"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import { TierChip } from "../ui/chip";
import { cn } from "../ui/cn";
import type { Epds, Explanation, MotherAlert, Score } from "./api";
import { TIER_FILL, ago, fmtDate, fmtDateTime, patternLabel, pctNum, signalLabel, triggerSummary, type T } from "./format";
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
    <div role="alert" data-testid="crisis-banner" className="rounded-[10px] bg-tier-urgent-soft px-4 py-3.5 ring-1 ring-inset ring-tier-urgent/40">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h3 className="text-[13px] font-semibold text-tier-urgent">{tr("crisis.title")}</h3>
        <TierChip tier="urgent" size="sm" label={tr("kindsShort.hard_crisis")} />
        <span className="text-[12px] text-ink-muted">
          {tr("crisis.raised", { ago: ago(alert.createdAt, now) })} · {tr(`status.${alert.status}`)}
        </span>
      </div>
      <p className="mt-1 text-[13px] text-ink">{tr("crisis.body")}</p>
      <ul className="mt-2 flex flex-col gap-0.5 text-[12px] text-ink-muted">
        {events.slice(-4).map((e, i) => (
          <li key={i}>
            <span className="font-mono tabular text-ink-subtle">{fmtDateTime(e.at)}</span>
            {" · "}
            <span className="text-ink">{triggerSummary({ kind: "hard_crisis", trigger: e }, t)}</span>
            {[...(e.firedBy ?? []).map((d) => tr(`detectors.${d}`)), ...(e.matches ?? []).filter((m) => !m.startsWith("epds.")).map(patternLabel)].map(
              (x) => ` · ${x}`,
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] text-ink-subtle">{tr("crisis.note")}</p>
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
        <p className="text-[13px] text-ink-muted">{tr("risk.none")}</p>
        <p className="mt-1 text-[13px] text-ink-subtle">{tr("risk.noneBody")}</p>
      </Panel>
    );
  }
  const p = pctNum(score.probability);
  const lo = pctNum(score.ciLow);
  const hi = pctNum(score.ciHigh);
  const delta = prev ? p - pctNum(prev.probability) : null;
  return (
    <section className="rounded-[10px] px-4 py-4 ring-1 ring-border" data-testid="risk-card">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-[13px] font-semibold text-ink">{tr("risk.title")}</h2>
        <TierChip tier={score.tier} size="sm" label={tr(`tiers.${score.tier}`)} />
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-1">
        <div className="font-mono text-[28px] font-medium leading-none tracking-[-0.02em] text-ink tabular" data-testid="risk-probability">
          {p}%
        </div>
        <div className="pb-0.5 text-[13px] text-ink-muted">
          {tr("risk.calibrated")} · <span className="font-mono tabular">{tr("risk.band", { lo, hi })}</span>
          {delta != null && delta !== 0 && (
            <span className="ml-2 font-mono tabular text-ink-subtle">
              {delta > 0 ? "+" : ""}
              {delta} {tr("risk.pts")}
            </span>
          )}
        </div>
      </div>
      {/* probability scale with CI band */}
      <div className="relative mt-4 h-1.5 rounded-full bg-ink/[0.08]" aria-hidden>
        <div
          className="absolute inset-y-0 rounded-full opacity-50"
          style={{ left: `${lo}%`, width: `${Math.max(1, hi - lo)}%`, background: TIER_FILL[score.tier] }}
        />
        <div
          className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-bg"
          style={{ left: `${p}%`, background: TIER_FILL[score.tier] }}
        />
      </div>
      <p className="mt-4 text-[13px] text-ink-subtle">
        {tr("risk.model")} <span className="font-mono">v{score.modelVersion}</span> · {tr("risk.asOf", { date: fmtDate(score.at) })} ·{" "}
        {score.drift?.drifting ? tr("risk.drifting") : tr("risk.stable")}
      </p>
      <p className="mt-1 text-[13px] text-ink-subtle">{tr("risk.disclaimer")}</p>
    </section>
  );
}

/* ---------------------------------------------------------------------------
   Why flagged — plain-language explanations, top 5.
   --------------------------------------------------------------------------- */
export function WhyFlagged({ explanations, triggerLines }: { explanations: Explanation[]; triggerLines: string[] }) {
  const tr = useTranslations("clinic");
  const top = [...explanations].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, 5);
  return (
    <Panel title={tr("why")}>
      {triggerLines.length > 0 && (
        <ul className="mb-3 flex flex-col gap-1">
          {triggerLines.map((l) => (
            <li key={l} className="text-[13px] text-ink-muted">
              {l}
            </li>
          ))}
        </ul>
      )}
      {top.length === 0 ? (
        <p className="text-[13px] text-ink-muted">{tr("whyPanel.none")}</p>
      ) : (
        <ol className="flex flex-col gap-2.5" data-testid="why-flagged">
          {top.map((e, i) => (
            <li key={i} className="flex gap-3 text-[13px] leading-[1.5]">
              <span className="w-4 shrink-0 font-mono text-ink-subtle tabular">{i + 1}</span>
              <span className="min-w-0 text-ink">
                {e.text}
                <span className="ml-2 text-ink-subtle">
                  {tr(e.direction === "raises" ? "whyPanel.raises" : "whyPanel.lowers")} · {signalLabel(e.signal)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-[12px] text-ink-subtle">{tr("whyPanel.foot")}</p>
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
        <p className="text-[13px] text-ink-muted">{tr("evidence.notConsented")}</p>
      ) : snippets.length === 0 ? (
        <p className="text-[13px] text-ink-muted">{tr("evidence.none")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {snippets.slice(0, 5).map((s) => (
            <li key={s.id} className="border-l-2 border-border pl-3">
              <blockquote className="text-[13px] leading-[1.5] text-ink">“{s.text ?? tr("evidence.unreadable")}”</blockquote>
              <div className="mt-0.5 font-mono text-[12px] text-ink-subtle">{fmtDate(s.at, { weekday: "short", day: "numeric", month: "short" })}</div>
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
const HEAT = ["bg-surface-sunken", "bg-[var(--mm-clinic-heat-1)]", "bg-[var(--mm-clinic-heat-2)]", "bg-[var(--mm-clinic-heat-3)]"];

export function EpdsBreakdown({ epds }: { epds: Epds[] }) {
  const tr = useTranslations("clinic");
  const weeks = epds.slice(-10);
  return (
    <Panel
      title={tr("epdsPanel.title")}
      eyebrow={tr("epdsPanel.sub", { n: epds.length })}
      actions={
        <span className="hidden items-center gap-1.5 text-[12px] text-ink-subtle sm:flex" aria-hidden>
          0{HEAT.map((h, i) => <span key={i} className={cn("size-2.5 rounded-[3px] ring-1 ring-inset ring-border", h)} />)}3
        </span>
      }
    >
      {weeks.length === 0 ? (
        <p className="text-[13px] text-ink-muted">{tr("epdsPanel.none")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1 text-[12px]">
            <thead>
              <tr className="text-[12px] text-ink-subtle">
                <th className="pr-3 text-left font-medium">{tr("epdsPanel.week")}</th>
                {Array.from({ length: 10 }, (_, i) => (
                  <th
                    key={i}
                    className={cn(
                      "w-7 text-center font-mono font-medium",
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
                  <td className="whitespace-nowrap pr-3 font-mono text-[12px] text-ink-muted tabular">
                    {fmtDate(w.at)}
                    {!w.translationValidated && (
                      <span className="ml-1 text-ink-subtle" title={tr("epdsPanel.unvalidated")}>
                        *
                      </span>
                    )}
                  </td>
                  {w.items.map((v, i) => {
                    const anx = i >= 2 && i <= 4;
                    const i10 = i === 9;
                    return (
                      <td key={i} className={cn("p-0", anx && "bg-ink/[0.04]", i === 2 && "rounded-l-[5px]", i === 4 && "rounded-r-[5px]")}>
                        <div
                          className={cn(
                            "mx-auto grid h-6 w-6 place-items-center rounded-[5px] font-mono text-[12px] tabular",
                            i10 && v > 0 ? "bg-tier-urgent text-[var(--mm-tier-urgent-on)] font-semibold" : HEAT[v] ?? HEAT[0],
                            !i10 && v >= 2 ? "text-[var(--mm-tier-urgent-on)]" : !(i10 && v > 0) && "text-ink-muted",
                            i10 && v === 0 && "ring-1 ring-inset ring-tier-urgent/25",
                          )}
                          title={`${tr(`epdsPanel.items.${i + 1}`)}: ${v}`}
                        >
                          {v}
                        </div>
                      </td>
                    );
                  })}
                  <td className={cn("pl-3 text-right font-mono tabular", w.total >= 13 ? "font-semibold text-ink" : "text-ink-muted")}>
                    {w.total}
                  </td>
                  <td className={cn("pl-3 text-right font-mono tabular", w.anxietySub >= 6 ? "font-semibold text-ink" : "text-ink-muted")}>{w.anxietySub}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-subtle">
            <span>
              <span className="mr-1 inline-block size-2 rounded-[2px] bg-ink/15" />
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
