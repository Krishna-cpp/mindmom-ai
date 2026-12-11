import { expect, test } from "@playwright/test";
import metrics from "../../../services/ml/reports/metrics.json";
import { readProjectReport, readSection, readTableRows } from "../lib/report-source";

test("judge pages expose report-derived evidence, architecture and feature status", async ({ page }) => {
  await page.goto("/evidence");
  const model = page.getByRole("table", { name: "Held-out model performance" }).getByRole("row", { name: /LightGBM/ });
  const score = metrics.test.lightgbm;
  await expect(model.getByRole("cell")).toHaveText([
    score.auroc.toFixed(3),
    `${(score.sensitivity * 100).toFixed(1)}%`,
    `${(score.specificity * 100).toFixed(1)}%`,
    score.brier.toFixed(3),
  ]);
  const ablation = page.getByRole("table", { name: "Ablation by feature set" });
  await expect(ablation.getByRole("row")).toHaveCount(metrics.ablation.length + 1);
  for (const row of metrics.ablation) {
    const featureRow = ablation.getByRole("row").filter({ has: page.getByRole("rowheader", { name: row.model, exact: true }) });
    await expect(featureRow.getByRole("cell").nth(1)).toHaveText(row.auroc.toFixed(3));
  }
  const redTeam = readProjectReport("tests/redteam/RESULTS.md");
  const lexicon = readTableRows(readSection(redTeam, "Frozen holdout round 2"));
  const safety = page.getByRole("table", { name: "Clean holdout crisis detection" });
  await expect(safety.getByRole("row", { name: /Offline lexicon/ }).getByRole("cell").first()).toHaveText(lexicon.find(([label]) => label === "Crisis recall")![1]!);
  await expect(page.locator("canvas")).toHaveCount(0);

  await page.getByRole("link", { name: "How it works" }).click();
  await expect(page.getByRole("heading", { name: "Safety path that bypasses the AI" })).toBeVisible();
  await expect(page.locator('img[src^="/diagrams/"]')).toHaveCount(2);
  await page.getByRole("link", { name: "Feature status" }).click();
  const expected = readTableRows(readProjectReport("docs/FEATURE_STATUS.md"));
  await expect(page.getByRole("table", { name: "MindMom feature status" }).getByRole("row")).toHaveCount(expected.length);
});
