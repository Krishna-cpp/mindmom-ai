import type { Metadata } from "next";
import { JudgePage, ReportPanel, ReportTable } from "@/components/judges/report";
import { readProjectReport, readTableRows } from "@/lib/report-source";

export const metadata: Metadata = { title: "Feature status" };

export default function StatusPage() {
  const [headings, ...features] = readTableRows(readProjectReport("docs/FEATURE_STATUS.md"));
  if (!headings || !features.length) throw new Error("Feature status table missing");

  return (
    <JudgePage title="Feature status" detail="Which parts run live, which use synthetic examples, and which simulate an outcome.">
      <ReportPanel title="What runs today">
        <p className="mb-4 max-w-prose text-sm text-ink-muted"><strong>Real</strong> is implemented. <strong>Real (synthetic data)</strong> is implemented and uses synthetic identities, examples or model training data. <strong>Mock</strong> simulates an outcome or service.</p>
        <ReportTable caption="MindMom feature status" headings={headings} rows={features} />
        <p className="mt-3 text-sm text-ink-muted">Generated from <code>docs/FEATURE_STATUS.md</code>.</p>
      </ReportPanel>
    </JudgePage>
  );
}
