import type { Metadata } from "next";
import Image from "next/image";
import { JudgePage, ReportPanel } from "@/components/judges/report";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorksPage() {
  return (
    <JudgePage title="How it works" detail="Mothers share check-ins with consent. MindMom helps their care team decide when to follow up.">
      <ReportPanel title="From a check-in to human care">
        <figure className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-focus" tabIndex={0} aria-label="Screening and care diagram">
          <Image className="h-auto min-w-[660px]" unoptimized src="/diagrams/screening-flow.svg" width={940} height={335} alt="Check-ins and optional voice start on the phone. Numeric voice features go to ML scoring and drift detection, which generate screening tiers for clinician review. The care team can assign an ASHA follow-up, coordinate consented family support or export a pseudonymous FHIR bundle." />
        </figure>
        <p className="mt-3 max-w-prose text-sm text-ink-muted">A clinician reviews model flags. The team can assign an ASHA task and export a pseudonymous FHIR R4 bundle to a configured server. Family access follows the active sharing link and shows only family-directed support.</p>
      </ReportPanel>
      <ReportPanel title="Safety path that bypasses the AI">
        <figure className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-focus" tabIndex={0} aria-label="Deterministic safety diagram">
          <Image className="h-auto min-w-[660px]" unoptimized src="/diagrams/safety-flow.svg" width={940} height={206} alt="An item 10 response, detected crisis language or Get help activates a deterministic path. The mother gets immediate help and the connected server records an urgent clinician alert." />
        </figure>
        <p className="mt-3 max-w-prose text-sm text-ink-muted">The installed mother app can open its cached help screen offline after it has loaded once. The clinician alert requires the server to receive the safety event.</p>
      </ReportPanel>
      <ReportPanel title="Privacy and consent">
        <ul className="list-disc space-y-2 pl-5 text-ink-muted">
          <li>Voice recordings stay on the phone. With voice consent, the browser sends numeric features.</li>
          <li>Free text is screened for safety before storage. Server retention and evidence sharing follow the mother’s consent settings.</li>
          <li>Sensitive stored fields use encryption. The model sees a pseudonymous identifier and consented features.</li>
          <li>A mother can revoke a family link and request erasure. Audit records document changes and care actions.</li>
        </ul>
      </ReportPanel>
    </JudgePage>
  );
}
