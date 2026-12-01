# Architecture

MindMom is a monorepo. It contains a Next.js 15 web app (mother PWA, ASHA mode, clinician console, demo room and API), a Python FastAPI ML service, a shared contracts package and PostgreSQL. The design rule is **safety and privacy by architecture**:
- Raw audio never leaves the phone.
- Crisis detection never depends on the ML service or the LLM.
- Mothers are pseudonymous to the ML service and to FHIR.

## 1. System context

```mermaid
flowchart LR
  M["Mother<br/>(PWA, own phone)"] -->|"check-ins, EPDS, chat<br/>(features only for voice)"| W
  A["ASHA worker<br/>(shared phone, offline)"] -->|"assisted check-ins<br/>queued & synced"| W
  C["Clinician / Counselor<br/>(console)"] <-->|"triage, actions, SSE live alerts"| W
  W["MindMom Web + API<br/>(Next.js)"] <-->|"pseudoId + features"| ML["ML service<br/>(FastAPI: score, drift, crisis classifier)"]
  W <-->|"guarded prompts"| LLM["LLM provider<br/>(mock default · Claude optional)"]
  W <--> DB[("PostgreSQL<br/>field-encrypted, append-only audit")]
  W -->|"FHIR R4 transaction bundles"| FHIR["Hospital FHIR server<br/>(HAPI R4)"]
  HIS["Hospital HIS<br/>(HL7 v2 ADT)"] -.->|"A04/A01 delivery events → auto-enrol"| W
  W -->|"tel: links"| H["Tele-MANAS 14416 · 112"]
```

## 2. Data flow and privacy boundaries

```mermaid
flowchart TB
  subgraph Phone["Mother's phone (trust boundary 1)"]
    MIC["Microphone PCM"] --> PX["On-device prosody extractor<br/>(lib/audio, Meyda)"]
    PX -->|"15 numbers + 13 MFCC means"| OUT
    TXT["Typed text"] --> LEX1["On-device crisis lexicon<br/>(assessTextSync)"]
    LEX1 -->|"crisis → /crisis (offline-capable)"| CS["Crisis screen"]
    TXT --> OUT["Outbox (IndexedDB)<br/>idempotent clientId"]
    CSV["Wearable CSV"] --> WF["On-device parse"] --> OUT
    MIC -. "zeroed & discarded" .-> X(("✕"))
  end
  OUT -->|"TLS"| API
  subgraph Server["Web/API (trust boundary 2)"]
    API["Route handlers<br/>RBAC + zod"] --> SAFE["Safety layer<br/>lexicon ∥ classifier ∥ LLM judge (OR)"]
    SAFE -->|"crisis"| ESC["Escalation<br/>hard_crisis alert, 15-min SLA"]
    API --> ENC["AES-256-GCM envelope encryption<br/>per-mother DEK"]
    ENC --> DB[("Postgres")]
    API --> SC["Scoring orchestrator"]
    ESC --> AUD["Hash-chained audit log"]
    ESC --> BUS["SSE bus"] --> CON["Clinician console"]
  end
  SC -->|"pseudoId, consented fields only;<br/>text used transiently, never stored"| ML["ML service"]
  ML -->|"probability, CI, tier, SHAP text, drift"| SC
  SC -->|"soft triggers"| ESC
```

**Consent gates every arrow.** Text is stored only if the text journal is on. Prosody is stored only if voice features are on, and snippets only if share-snippets is on. Safety screening runs on free text *even when storage is not consented*: we screen it but don't keep it. That trade-off is documented in `PRIVACY_ETHICS.md`.

## 3. Sequence: emergency flow (EPDS item 10 > 0)

```mermaid
sequenceDiagram
  autonumber
  participant Mo as Mother (PWA)
  participant API as /api/epds
  participant S as Safety layer (deterministic)
  participant E as Escalation
  participant DB as Postgres + Audit
  participant Bus as SSE bus
  participant Cl as On-call clinician
  participant ML as ML service
  Mo->>API: POST items[10] (item10 = 1)
  API->>S: assessEpds(items)  — before any storage or model call
  S-->>API: crisis = true (epds_item10)
  API->>E: escalateHard()
  E->>DB: Alert(hard_crisis, slaDueAt = now+15m) + audit entry
  E->>Bus: alert.created
  Bus-->>Cl: live toast, queue jumps to top, SLA timer starts
  opt trusted contact pre-consented
    E->>DB: audit "trusted_contact.notified" (simulated channel)
  end
  API-->>Mo: { crisis: true }
  Mo->>Mo: navigate /crisis → "You're not alone" · tel:14416 · tel:112
  API->>ML: rescore (best-effort; failure does not affect steps 2–8)
  Cl->>API: action call / refer_telemanas / mark_reviewed (audited)
```

Crisis language in chat follows the same path through `screenText()`. The LLM is **never called** for a message the safety layer flags, and every LLM reply passes through output guardrails and the lexicon before the mother sees it.

## 4. Deployment

```mermaid
flowchart LR
  subgraph Edge["Mother / ASHA devices"]
    PWA["Installable PWA<br/>service worker · IndexedDB outbox"]
  end
  subgraph DC["District hospital / state data centre (India region)"]
    LB["TLS termination"] --> WEB["Next.js (Node 22) ×2"]
    WEB --> PG[("PostgreSQL 16<br/>encrypted volume, PITR")]
    WEB --> MLS["ML FastAPI ×2<br/>(stateless, artifacts v-pinned)"]
    WEB --> KMS["KMS / HSM<br/>master key (wraps DEKs)"]
    WEB --> HAPI["FHIR R4 server<br/>(HAPI or hospital FHIR)"]
  end
  PWA --> LB
  WEB -.->|"optional, contractual DPA"| LLM["LLM API"]
  HIS["Hospital HIS"] -->|"HL7 v2 ADT over MLLP → FHIR"| HAPI
```

**Prototype vs production:**

| Concern | Prototype (this repo) | Production path |
|---|---|---|
| Database | `embedded-postgres` locally (`pnpm --filter web localdb`) | Managed Postgres in an India region, PITR, encrypted volumes |
| Keys | `MASTER_KEY_B64` env | KMS/HSM; DEK rotation |
| Identity | Signed demo cookie per role | Hospital OIDC/SSO for staff; phone OTP or ABHA for mothers |
| Realtime | In-process SSE bus | Postgres LISTEN/NOTIFY or Redis pub/sub |
| LLM | Mock by default; Claude via env | Contracted provider with DPA; or an on-prem model |
| FHIR | Public HAPI R4 test server (synthetic, pseudonymous only) or local HAPI container | Hospital FHIR / ABDM-compliant HIU/HIP |

## 5. FHIR R4 integration

`lib/fhir/resources.ts` builds a transaction Bundle per mother. The clinician console shows it and can post it to HAPI with a round-trip read-back (`/api/mothers/:id/fhir`).

| Resource | Content | Codes |
|---|---|---|
| `Patient` | Pseudonymous identifier only (`…/pseudo-id`), age band and residence extensions, preferred language. No name, phone or address | — |
| `QuestionnaireResponse` | One per EPDS week; items linked to LOINC; tag shows validated or unvalidated translation | Panel **71354-5**; items **71344-6 … 71353-7** (item 10 = 71353-7) |
| `Observation` (EPDS total) | Weekly total, `derivedFrom` the QR | **99046-5** Total score [EPDS] |
| `Observation` (check-ins) | 7-day means of mood, sleep and energy | MindMom CodeSystem |
| `RiskAssessment` | Probability, qualitative tier, rationale = plain-language SHAP explanations, confidence band, "requires human review" | MindMom model CodeSystem |
| `Flag` | One per alert (hard_crisis = "Safety concern — urgent review") | flag-category `clinical` |
| `ServiceRequest` + `Communication` | Referrals to a counselor or Tele-MANAS from console actions | — |
| `Consent` | Layered consent; a permit/deny provision per scope; versioned | LOINC 59284-0 Patient Consent |

The LOINC codes were verified through the NLM LOINC mirror, with the panel, total and item 10 cross-checked on tx.fhir.org (see `SOURCES.md`). The SNOMED CT code 58703003 "Postpartum depression" is **deliberately not emitted**, because MindMom does not diagnose.

### Hospital integration path
1. **Auto-enrolment from delivery events.** The hospital HIS emits HL7 v2 **ADT^A04/A01** (registration or admission) and the delivery record. An interface engine (e.g. Mirth/NextGen Connect) maps it to a FHIR `Patient` plus an `Encounter`. MindMom subscribes (FHIR Subscription, or polls `Encounter?type=delivery`), creates the pseudonymous mother record, and the ASHA or nurse completes consent at discharge.
2. **Write-back.** MindMom posts `QuestionnaireResponse`, `Observation`, `RiskAssessment` and `Flag` to the hospital FHIR server, so flags appear in the clinician's existing EHR worklist.
3. **Referrals.** A `ServiceRequest` goes to the district mental-health programme or Tele-MANAS; a `Communication` records outreach.
4. **ABDM/ABHA (India).** With the mother's consent, link her ABHA number as a `Patient.identifier` and exchange records as an ABDM HIP/HIU using the NRCeS FHIR Implementation Guide (v6.5.0, see `SOURCES.md`). The consent artefacts map onto our `Consent` resources. The prototype does not implement ABDM gateway calls.
5. **Erasure.** "Delete my data" also deletes the mother's FHIR resources (`deleteFhirForMother`) when FHIR is enabled.

## 6. Code map

| Concern | Location |
|---|---|
| Contracts (TS) / mirror (Py) | `packages/shared/src/index.ts` / `services/ml/api/schemas.py` |
| Crisis lexicon and normaliser | `apps/web/lib/safety/` |
| Escalation and SLAs | `apps/web/lib/escalation/` |
| LLM provider and guardrails | `apps/web/lib/llm/` |
| Encryption / audit / RBAC | `apps/web/lib/{crypto,audit,rbac}/` |
| On-device audio / wearable / offline outbox | `apps/web/lib/{audio,wearable,offline}/` |
| FHIR | `apps/web/lib/fhir/` |
| Demo replay | `apps/web/lib/demo/replay.ts` |
| ML: synth / features / drift / models / explain / eval / safety | `services/ml/{synth,features,drift,models,explain,eval,safety}/` |
