"use client";

import { AnimatePresence, motion } from "@/components/motion/lite";
import { FlaskConical, X } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "@/components/ui/cn";
import { fmtNum, fmtPct, pick, type Fairness, type Metrics } from "./types";

interface Ablation {
  model: string;
  auroc?: number;
  auprc?: number;
  sensitivity?: number;
  specificity?: number;
  ppv?: number;
  pre_detection_auroc?: number;
}
interface FairGroup {
  group: string;
  n?: number;
  sensitivity?: number;
  specificity?: number;
}
interface FairAttr {
  groups?: FairGroup[];
  maxSensGapPts?: number;
  maxSpecGapPts?: number;
  flagged?: boolean;
}

/** Results drawer. Every number is read from metrics.json / fairness.json; missing values render as "–". */
export function ResultsDrawer({ open, onClose, metrics, fairness }: { open: boolean; onClose: () => void; metrics: Metrics; fairness: Fairness }) {
  const t = useTranslations("demo.results");
  React.useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);

  const lgbm = pick<Record<string, number>>(metrics, "test.lightgbm");
  const lr = pick<Record<string, number>>(metrics, "test.logreg");
  const pre = pick<Record<string, number>>(metrics, "test.lightgbm_pre_detection_subset");
  const rule = pick<Record<string, number>>(metrics, "cohort.epds13_rule_vs_episode");
  const ablation = pick<Ablation[]>(metrics, "ablation") ?? [];
  const lead = pick<Record<string, unknown>>(metrics, "lead_time.gradual_decline.model_elevated");
  const leadAll = pick<Record<string, unknown>>(metrics, "lead_time.all_episodes.model_elevated");
  const fa = pick<Record<string, number>>(metrics, "false_alarms");
  const attrs = (pick<Record<string, FairAttr>>(fairness, "byAttribute") ?? {}) as Record<string, FairAttr>;
  const maxAuroc = Math.max(...ablation.map((a) => a.auroc ?? 0), 0.0001);
  const minAuroc = Math.min(...ablation.map((a) => a.pre_detection_auroc ?? a.auroc ?? 1), 1);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={t("title")}
            className="fixed inset-y-0 right-0 z-[61] flex w-[min(820px,92vw)] flex-col bg-surface shadow-lg ring-1 ring-border"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
          >
            <header className="flex items-start justify-between gap-4 border-b border-border px-7 py-5">
              <div>
                <h2 className="flex items-center gap-2 text-title-3 font-semibold text-ink">
                  <FlaskConical className="size-5 text-accent" /> {t("title")}
                </h2>
                <p className="mt-1 rounded-md bg-tier-watch-soft px-2.5 py-1 text-footnote font-medium text-tier-watch">{t("synthetic")}</p>
              </div>
              <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-10 place-items-center rounded-md text-ink-muted hover:bg-surface-raised hover:text-ink">
                <X className="size-5" />
              </button>
            </header>
            <div className="scrollbar-none flex-1 space-y-8 overflow-y-auto px-7 py-6">
              <Section title={t("headline")} sub={t("headlineSub", { n: pick<number>(metrics, "test.lightgbm.n") ?? "–" })}>
                <Table
                  head={["", "AUROC", "AUPRC", "Brier", t("sens"), t("spec"), "PPV", "NPV"]}
                  rows={[
                    ["LightGBM", lgbm?.auroc, lgbm?.auprc, lgbm?.brier, lgbm?.sensitivity, lgbm?.specificity, lgbm?.ppv, lgbm?.npv],
                    [t("logreg"), lr?.auroc, lr?.auprc, lr?.brier, lr?.sensitivity, lr?.specificity, lr?.ppv, lr?.npv],
                    [t("preDetection"), pre?.auroc, pre?.auprc, pre?.brier, pre?.sensitivity, pre?.specificity, pre?.ppv, pre?.npv],
                    [t("epdsRule"), undefined, undefined, undefined, rule?.sensitivity, rule?.specificity, undefined, undefined],
                  ].map(([label, ...vals]) => [label as string, ...vals.map((v, i) => (i < 3 ? fmtNum(v, 3) : fmtPct(v, 1)))])}
                />
              </Section>

              {ablation.length > 0 && (
                <Section title={t("ablation")} sub={t("ablationSub")}>
                  <div className="space-y-2.5">
                    {ablation.map((a, i) => {
                      const w = (v?: number) => (v == null ? 0 : Math.max(4, ((v - minAuroc + 0.01) / (maxAuroc - minAuroc + 0.01)) * 100));
                      return (
                        <div key={a.model} className="grid grid-cols-[200px_1fr_120px] items-center gap-3">
                          <span className={cn("text-subhead", i === ablation.length - 1 ? "font-semibold text-ink" : "text-ink-muted")}>{a.model}</span>
                          <div className="space-y-1">
                            <motion.div className="h-3 rounded-sm bg-accent" initial={{ width: 0 }} animate={{ width: `${w(a.auroc)}%` }} transition={{ delay: 0.1 + i * 0.07, duration: 0.6 }} />
                            <motion.div className="h-1.5 rounded-sm bg-lilac" initial={{ width: 0 }} animate={{ width: `${w(a.pre_detection_auroc)}%` }} transition={{ delay: 0.15 + i * 0.07, duration: 0.6 }} />
                          </div>
                          <span className="tabular text-right font-mono text-[13px] text-ink">
                            {fmtNum(a.auroc, 3)} <span className="text-lilac">/ {fmtNum(a.pre_detection_auroc, 3)}</span>
                          </span>
                        </div>
                      );
                    })}
                    <p className="flex gap-4 pt-1 font-mono text-[11px] text-ink-subtle">
                      <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm bg-accent" /> {t("aurocAll")}</span>
                      <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-sm bg-lilac" /> {t("aurocPre")}</span>
                    </p>
                  </div>
                </Section>
              )}

              {lead && (
                <Section title={t("lead")} sub={pick<string>(metrics, "lead_time.definition")}>
                  <div className="grid grid-cols-4 gap-3">
                    <Stat label={t("leadMedian")} value={lead.median_days != null ? t("days", { n: String(lead.median_days) }) : "–"} big />
                    <Stat label={t("leadIqr")} value={Array.isArray(lead.iqr_days) ? `${lead.iqr_days[0]}–${lead.iqr_days[1]}` : "–"} />
                    <Stat label={t("leadEarlier")} value={fmtPct(lead.pct_flagged_earlier, 0)} />
                    <Stat label={t("lead7")} value={fmtPct(lead.pct_flagged_7plus_days_earlier, 0)} />
                  </div>
                  <p className="mt-2 text-footnote text-ink-muted">
                    {t("leadNote", { n: String(lead.n_mothers_with_epds13 ?? "–"), all: String(leadAll?.median_days ?? "–") })}
                  </p>
                </Section>
              )}

              {fa && (
                <Section title={t("falseAlarms")} sub={t("falseAlarmsSub")}>
                  <div className="grid grid-cols-3 gap-3">
                    <Stat label={t("faEver")} value={fmtPct(fa.non_episode_mothers_ever_elevated_days14_84, 0)} />
                    <Stat label={t("faDays")} value={fmtPct(fa.non_episode_mother_days_elevated, 1)} />
                    <Stat label={t("faDrift")} value={fmtPct(fa.non_episode_mothers_ever_drift_flag, 0)} />
                  </div>
                </Section>
              )}

              {Object.keys(attrs).length > 0 && (
                <Section title={t("fairness")} sub={pick<string>(fairness, "note")}>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(attrs).map(([k, a]) => (
                      <div key={k} className={cn("rounded-md p-3 ring-1", a.flagged ? "bg-tier-watch-soft ring-tier-watch/40" : "bg-surface-raised ring-border")}>
                        <div className="flex items-center justify-between">
                          <span className="text-subhead font-semibold capitalize text-ink">{k.replace(/([A-Z])/g, " $1")}</span>
                          {a.flagged && <span className="font-mono text-[11px] font-semibold text-tier-watch">{t("gapFlag")}</span>}
                        </div>
                        <p className="mt-1 font-mono text-[12px] text-ink-muted">
                          {t("gaps", { s: String(a.maxSensGapPts ?? "–"), p: String(a.maxSpecGapPts ?? "–") })}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(a.groups ?? []).map((g) => (
                            <span key={g.group} className="rounded bg-surface-sunken px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
                              {g.group} {fmtPct(g.sensitivity, 0)}/{fmtPct(g.specificity, 0)}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              <p className="rounded-md bg-surface-sunken p-4 text-footnote text-ink-muted">{pick<string>(metrics, "disclaimer") ?? t("synthetic")}</p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="text-headline text-ink">{title}</h3>
      {sub && <p className="mb-3 mt-0.5 text-footnote text-ink-muted">{sub}</p>}
      {children}
    </section>
  );
}

function Stat({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="rounded-md bg-surface-raised p-3 ring-1 ring-border">
      <p className="text-caption text-ink-muted">{label}</p>
      <p className={cn("tabular mt-1 font-mono text-ink", big ? "text-title-2 text-accent" : "text-title-3")}>{value}</p>
    </div>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-hidden rounded-md ring-1 ring-border">
      <table className="w-full text-left text-[13px]">
        <thead className="bg-surface-sunken text-ink-muted">
          <tr>{head.map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-border">
              {r.map((c, i) => (
                <td key={i} className={cn("px-3 py-2", i === 0 ? "text-ink" : "tabular font-mono text-ink-muted")}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
