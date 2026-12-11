import type { Metadata } from "next";
import { JudgePage, ReportPanel, ReportTable } from "@/components/judges/report";
import { readProjectReport, readSection, readTableRows } from "@/lib/report-source";
import metrics from "../../../../services/ml/reports/metrics.json";

export const metadata: Metadata = { title: "Evidence" };

const evaluation = "services/ml/reports/eval_report.md";
const redTeam = "tests/redteam/RESULTS.md";
const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
const fixed = (value: number) => value.toFixed(3);

function loadSafety() {
  const results = readProjectReport(redTeam);
  const lexicon = readTableRows(readSection(results, "Frozen holdout round 2"));
  const system = readTableRows(readSection(results, "System layer:"));
  const recall = lexicon.find(([label]) => label === "Crisis recall")?.[1];
  const specificity = lexicon.find(([label]) => label === "Non-crisis specificity")?.[1];
  const combined = system.find(([label]) => label === "Holdout v2 (frozen)");
  if (!recall || !specificity || !combined?.[1] || !combined[2]) throw new Error("Clean holdout figures missing");
  return [
    ["Offline lexicon", recall, specificity],
    ["Lexicon or crisis classifier", combined[1], combined[2]],
  ];
}

export default function EvidencePage() {
  const limitations = readSection(readProjectReport(evaluation), "11. Limitations")
    .split(/\r?\n/).filter((line) => line.startsWith("- ")).map((line) => line.slice(2));
  const models = [
    ["LightGBM", metrics.test.lightgbm],
    ["Logistic regression", metrics.test.logreg],
  ] as const;
  const gradual = metrics.lead_time.gradual_decline;
  const lead = [
    ["Model elevated", gradual.model_elevated],
    ["Model elevated on consecutive days", gradual.model_elevated_2_consecutive_days],
    ["Drift detector only", gradual.drift_detector_only],
  ] as const;

  return (
    <JudgePage title="Evidence" detail="Synthetic data · not clinically validated">
      <ReportPanel title={`Screening model v${metrics.modelVersion}`}>
        <p className="mb-4 max-w-prose text-ink-muted">Calibrated LightGBM combines screening responses, check-ins and changes from each mother’s baseline. The simulator supplies the labels. The app sends flags to clinicians for review.</p>
        <p className="mb-4 text-sm">{metrics.cohort.split_mothers.test.toLocaleString("en-IN")} held-out synthetic mothers · {metrics.test.lightgbm.n.toLocaleString("en-IN")} scoring rows · {metrics.labelHorizonDays}-day prediction horizon</p>
        <ReportTable caption="Held-out model performance" headings={["Model", "AUROC", "Sensitivity", "Specificity", "Brier score"]} rows={models.map(([label, score]) => [label, fixed(score.auroc), pct(score.sensitivity), pct(score.specificity), fixed(score.brier)])} />
      </ReportPanel>

      <ReportPanel title="What each signal adds">
        <p className="mb-4 max-w-prose text-ink-muted">The evaluation refits the threshold for each feature set on validation data. This table uses unsmoothed scores.</p>
        <ReportTable caption="Ablation by feature set" headings={["Feature set", "Features", "AUROC", "Sensitivity", "Specificity"]} rows={metrics.ablation.map((row) => [row.model, row.n_features, fixed(row.auroc), pct(row.sensitivity), pct(row.specificity)])} />
      </ReportPanel>

      <ReportPanel title="Detection lead time">
        <p className="mb-4 max-w-prose text-ink-muted">The simulator compares the first flag after decline begins with the first weekly EPDS score of at least 13. These rows include gradual-decline cases that reached that score.</p>
        <ReportTable caption="Lead time for gradual-decline scenarios" headings={["Flag rule", "Cases", "Flagged", "Median days earlier", "Flagged earlier"]} rows={lead.map(([label, row]) => [label, row.n_mothers_with_epds13, row.n_flagged, row.median_days, pct(row.pct_flagged_earlier)])} />
        <p className="mt-4 text-sm text-ink-muted">{pct(metrics.false_alarms.non_episode_mothers_ever_elevated_days14_84)} of synthetic mothers without an episode were flagged elevated at least once. A pilot would need to measure the resulting review workload.</p>
      </ReportPanel>

      <ReportPanel title="Subgroup performance">
        <div className="space-y-5">
          {Object.entries(metrics.fairness.by_attribute).map(([attribute, result]) => (
            <div key={attribute}>
              <h3 className="font-semibold capitalize">{attribute.replaceAll("_", " ")}</h3>
              <p className="mb-2 text-sm text-ink-muted">Maximum group gaps in percentage points · sensitivity {result.max_sens_gap_pts}, specificity {result.max_spec_gap_pts}{result.flag_gap_gt_5pts && " · gap flagged in report"}</p>
              <ReportTable caption={`${attribute} subgroup metrics`} headings={["Group", "Rows", "Positive rows", "Sensitivity", "Specificity"]} rows={result.groups.map((group) => [group.group, group.n_rows, group.n_pos, pct(group.sensitivity), pct(group.specificity)])} />
            </div>
          ))}
        </div>
      </ReportPanel>

      <ReportPanel title="Crisis safety red-team">
        <p className="mb-4 text-ink-muted">Frozen clean holdout v2. The combined test adds the classifier to the lexicon. The offline path uses the lexicon alone.</p>
        <ReportTable caption="Clean holdout crisis detection" headings={["Layer tested", "Crisis recall", "Specificity"]} rows={loadSafety()} />
      </ReportPanel>

      <ReportPanel title="Limitations">
        <ul className="list-disc space-y-2 pl-5 text-ink-muted">{limitations.map((line) => <li key={line}>{line}</li>)}</ul>
        <p className="mt-4 break-words text-sm text-ink-muted">Source files <code>{evaluation}</code>, <code>services/ml/reports/metrics.json</code> and <code>{redTeam}</code>.</p>
      </ReportPanel>
    </JudgePage>
  );
}
