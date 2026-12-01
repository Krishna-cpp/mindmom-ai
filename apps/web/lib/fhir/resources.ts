/**
 * FHIR R4 resource builders. Patient is pseudonymous (identifier = pseudoId only,
 * no name/phone/address). Codes:
 *   - LOINC 71354-5  Edinburgh Postnatal Depression Scale [EPDS] (panel)      — verified, see docs/SOURCES.md
 *   - LOINC 99046-5  Total score [EPDS]                                        — verified, see docs/SOURCES.md
 *   - Item-level LOINC codes 71344-6 … 71353-7 — verified, see docs/SOURCES.md
 * Custom CodeSystem for MindMom-specific concepts lives under SYSTEM_URL.
 */
export const SYSTEM_URL = "https://mindmom.example.org/fhir";
const LOINC = "http://loinc.org";

/** Fill only with codes verified against loinc.org (docs/SOURCES.md). Empty → linkId only. */
export const EPDS_ITEM_LOINC: Record<number, string> = {
  1: "71344-6", 2: "71345-3", 3: "71346-1", 4: "71347-9", 5: "71348-7",
  6: "71349-5", 7: "71350-3", 8: "71351-1", 9: "71352-9", 10: "71353-7",
}; // verified via NLM LOINC mirror; panel/total/item10 cross-checked on tx.fhir.org (docs/SOURCES.md)

export interface FhirInput {
  pseudoId: string;
  ageBand: string;
  region: string;
  locale: string;
  epds: Array<{ id?: string; at: string | Date; items: number[]; total: number; translationValidated: boolean }>;
  checkIns: Array<{ at: string | Date; mood?: number | null; sleep?: number | null; energy?: number | null }>;
  score?: { at: string | Date; probability: number; ciLow: number; ciHigh: number; tier: string; modelVersion: string; explanations: Array<{ text: string }> } | null;
  alerts: Array<{ id: string; kind: string; status: string; createdAt: string | Date; actions: Array<{ type: string; createdAt: string | Date }> }>;
  consent: Record<string, unknown> & { version: string | null };
}

const iso = (d: string | Date) => (typeof d === "string" ? d : d.toISOString());
const TIER_DISPLAY: Record<string, string> = { low: "Low", watch: "Watch", elevated: "Elevated", urgent: "Urgent" };

export function buildBundle(x: FhirInput) {
  const patientRef = `urn:uuid:patient-${x.pseudoId}`;
  const entries: Array<{ fullUrl: string; resource: Record<string, unknown>; request: { method: string; url: string; ifNoneExist?: string } }> = [];
  const add = (id: string, resource: Record<string, unknown>, ifNoneExist?: string) =>
    entries.push({ fullUrl: `urn:uuid:${id}`, resource, request: { method: "POST", url: String(resource.resourceType), ...(ifNoneExist ? { ifNoneExist } : {}) } });

  add(
    `patient-${x.pseudoId}`,
    {
      resourceType: "Patient",
      identifier: [{ system: `${SYSTEM_URL}/pseudo-id`, value: x.pseudoId }],
      gender: "female",
      communication: [{ language: { coding: [{ system: "urn:ietf:bcp:47", code: x.locale }] }, preferred: true }],
      extension: [
        { url: `${SYSTEM_URL}/StructureDefinition/age-band`, valueString: x.ageBand },
        { url: `${SYSTEM_URL}/StructureDefinition/residence`, valueString: x.region },
      ],
      meta: { tag: [{ system: `${SYSTEM_URL}/tags`, code: "synthetic-demo", display: "Synthetic prototype data" }] },
    },
    `identifier=${SYSTEM_URL}/pseudo-id|${x.pseudoId}`,
  );

  x.epds.forEach((e, i) => {
    add(`qr-${x.pseudoId}-${i}`, {
      resourceType: "QuestionnaireResponse",
      status: "completed",
      questionnaire: `${SYSTEM_URL}/Questionnaire/epds`,
      subject: { reference: patientRef },
      authored: iso(e.at),
      meta: { tag: [{ system: `${SYSTEM_URL}/tags`, code: e.translationValidated ? "validated-translation" : "unvalidated-translation" }] },
      item: e.items.map((v, k) => ({
        linkId: `epds-${k + 1}`,
        ...(EPDS_ITEM_LOINC[k + 1] ? { code: [{ system: LOINC, code: EPDS_ITEM_LOINC[k + 1] }] } : {}),
        answer: [{ valueInteger: v }],
      })),
    });
    add(`obs-epds-${x.pseudoId}-${i}`, {
      resourceType: "Observation",
      status: "final",
      category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "survey" }] }],
      code: { coding: [{ system: LOINC, code: "99046-5", display: "Total score [EPDS]" }] },
      subject: { reference: patientRef },
      effectiveDateTime: iso(e.at),
      valueQuantity: { value: e.total, unit: "{score}", system: "http://unitsofmeasure.org", code: "{score}" },
      derivedFrom: [{ reference: `urn:uuid:qr-${x.pseudoId}-${i}` }],
    });
  });

  // Daily check-in signals summarised as one Observation (last 7 days means) to keep the bundle small.
  const last7 = x.checkIns.slice(-7);
  const mean = (k: "mood" | "sleep" | "energy") => {
    const v = last7.map((c) => c[k]).filter((n): n is number => typeof n === "number");
    return v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : null;
  };
  if (last7.length) {
    add(`obs-checkin-${x.pseudoId}`, {
      resourceType: "Observation",
      status: "final",
      category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "survey" }] }],
      code: { coding: [{ system: `${SYSTEM_URL}/CodeSystem/signals`, code: "checkin-7d", display: "Daily check-in self-ratings, 7-day mean (1–5)" }] },
      subject: { reference: patientRef },
      effectivePeriod: { start: iso(last7[0]!.at), end: iso(last7.at(-1)!.at) },
      component: (["mood", "sleep", "energy"] as const).flatMap((k) => {
        const v = mean(k);
        return v === null ? [] : [{ code: { coding: [{ system: `${SYSTEM_URL}/CodeSystem/signals`, code: k }] }, valueQuantity: { value: v, unit: "{rating}" } }];
      }),
    });
  }

  if (x.score) {
    add(`risk-${x.pseudoId}`, {
      resourceType: "RiskAssessment",
      status: "final",
      subject: { reference: patientRef },
      occurrenceDateTime: iso(x.score.at),
      method: { coding: [{ system: `${SYSTEM_URL}/CodeSystem/models`, code: x.score.modelVersion, display: "MindMom late-fusion screening model (prototype, synthetic-trained, not clinically validated)" }] },
      basis: [{ reference: `urn:uuid:obs-checkin-${x.pseudoId}` }],
      prediction: [
        {
          outcome: { text: "Elevated likelihood of perinatal mood concern warranting clinician review (screening, not diagnostic)" },
          probabilityDecimal: +x.score.probability.toFixed(4),
          qualitativeRisk: { coding: [{ system: `${SYSTEM_URL}/CodeSystem/tier`, code: x.score.tier, display: TIER_DISPLAY[x.score.tier] ?? x.score.tier }] },
          rationale: x.score.explanations.map((e) => e.text).join(" · "),
        },
      ],
      note: [{ text: `Confidence band ${(x.score.ciLow * 100).toFixed(0)}–${(x.score.ciHigh * 100).toFixed(0)}%. Requires human review.` }],
    });
  }

  x.alerts.forEach((a, i) => {
    add(`flag-${x.pseudoId}-${i}`, {
      resourceType: "Flag",
      status: a.status === "reviewed" ? "inactive" : "active",
      category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/flag-category", code: "clinical" }] }],
      code: { coding: [{ system: `${SYSTEM_URL}/CodeSystem/alert-kind`, code: a.kind }], text: a.kind === "hard_crisis" ? "Safety concern — urgent review" : `Screening flag: ${a.kind}` },
      subject: { reference: patientRef },
      period: { start: iso(a.createdAt) },
    });
    for (const act of a.actions.filter((y) => y.type.startsWith("refer_"))) {
      add(`sr-${x.pseudoId}-${i}-${act.type}`, {
        resourceType: "ServiceRequest",
        status: "active",
        intent: "order",
        subject: { reference: patientRef },
        authoredOn: iso(act.createdAt),
        code: { text: act.type === "refer_telemanas" ? "Referral to Tele-MANAS (14416)" : "Referral to perinatal counselor" },
        reasonReference: [{ reference: `urn:uuid:flag-${x.pseudoId}-${i}` }],
      });
      add(`comm-${x.pseudoId}-${i}-${act.type}`, {
        resourceType: "Communication",
        status: "completed",
        subject: { reference: patientRef },
        sent: iso(act.createdAt),
        payload: [{ contentString: "Referral created from MindMom triage console." }],
      });
    }
  });

  const provisions = Object.entries(x.consent)
    .filter(([k, v]) => k !== "version" && typeof v === "boolean")
    .map(([k, v]) => ({ type: v ? "permit" : "deny", purpose: [{ system: `${SYSTEM_URL}/CodeSystem/consent-scope`, code: k }] }));
  add(`consent-${x.pseudoId}`, {
    resourceType: "Consent",
    status: "active",
    scope: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/consentscope", code: "patient-privacy" }] },
    category: [{ coding: [{ system: "http://loinc.org", code: "59284-0", display: "Patient Consent" }] }],
    patient: { reference: patientRef },
    dateTime: new Date().toISOString(),
    policyRule: { text: `MindMom layered consent ${x.consent.version ?? "n/a"}` },
    provision: { type: "deny", provision: provisions },
  });

  return { resourceType: "Bundle", type: "transaction", entry: entries };
}
