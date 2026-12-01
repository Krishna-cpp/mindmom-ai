# Judging map: feature → criterion

Weights: **Innovation 20% · Feasibility 20% · Impact 20% · Technical quality 15% · Ethics, privacy and safety 15%**. Every number here is from `services/ml/reports/` or `tests/redteam/RESULTS.md`, on synthetic data.

| Feature | Where | Innovation | Feasibility | Impact | Tech quality | Ethics/Safety | Evidence |
|---|---|:-:|:-:|:-:|:-:|:-:|---|
| **Personal-baseline drift detection** (rolling z, CUSUM, hand-rolled BOCPD on her own baseline) | `services/ml/drift/`, console drift ribbons | ●●● | ● | ●● | ●●● | | Ablation: adding drift lifts specificity from 0.851 to 0.900 at the same sensitivity; AUROC before EPDS ≥ 13 rises from 0.892 to 0.933 |
| **Earlier detection than the questionnaire** | demo `/demo` (Meera) | ●●● | | ●●● | ●● | | Median **17 days** earlier than an EPDS ≥ 13 rule on gradual decline (IQR 11–28); Meera flagged on day 27 vs EPDS ≥ 13 on day 42 |
| **Privacy-by-architecture voice**: raw audio never leaves the phone; only the prosody vector does | `lib/audio/`, "What left my phone" panel | ●●● | ●● | ● | ●● | ●●● | Unit-tested extractor (pitch within 3%); vector < 1 KB; the check-in schema has no audio field at all |
| **Hard-wired safety layer**: 3 OR-ed detectors, model-independent, offline | `lib/safety/`, `lib/escalation/`, `/crisis` | ●● | ●●● | ●● | ●●● | ●●● | Frozen holdout v2: lexicon + classifier 100% recall / 100% specificity; fail-safe tests with ML down |
| **Multilingual crisis lexicon** (en / hi Devanagari / Hinglish / kn script / romanised Kannada) with a typo, leetspeak and elongation normaliser | `lib/safety/lexicon.ts` | ●● | ●● | ●●● | ●● | ●●● | Honest round-1 holdout 52.2%, then round-2 94.1%; misses published |
| **Emergency flow**: Tele-MANAS 14416 / 112 one-tap, 15-minute SLA urgent alert, trusted contact only if consented | `/crisis`, `config/helplines.json` | ● | ●●● | ●●● | ● | ●●● | Integration test: alert created with a 15-minute SLA and pushed live over SSE |
| **ASHA mode**: shared phone, per-mother PIN, voice-led, offline outbox | `/asha`, `lib/offline/` | ●● | ●●● | ●●● | ●● | ●● | Reaches >1M ASHA workers' workflow (WHO India, `SOURCES.md`) |
| **Explainable clinician console**: tier, calibrated probability and band, plain-language SHAP, evidence snippets, EPDS heat-row, ⌘K, J/K/E/R | `/clinic` | ●● | ●●● | ●● | ●●● | ●● | No raw feature names reach the UI (test) |
| **Calibrated late-fusion model** with LR baseline, ablations, FN analysis, robustness sweep | `services/ml/` | ●● | ●● | ● | ●●● | ●● | LightGBM AUROC 0.969, sensitivity 0.914, specificity 0.921, Brier 0.032 (synthetic test set) |
| **Fairness monitor**: sensitivity and specificity by language, age, rural/urban, literacy; gaps > 5 points flagged | `/clinic/cohort`, `BIAS_SAFETY_REVIEW.md` | ● | ●● | ●● | ●● | ●●● | 2 gaps flagged and published: age-band sensitivity 5.8 pts, literacy specificity 5.9 pts |
| **Mother never sees a risk score**: supportive "Your weeks" view instead | `/mom` | ●● | ● | ●● | | ●●● | Mother API returns no score or tier (by design, in code) |
| **Layered, revocable, versioned consent** (8 scopes, what/why/who/how-long; also stored as FHIR Consent) | onboarding, `/mom/privacy`, `lib/consent.ts` | ● | ●● | ● | ●● | ●●● | Integration test: append-only versions, revocation |
| **Field-level envelope encryption + crypto-shredding delete-my-data** | `lib/crypto/`, `DELETE /api/mothers/:id` | ● | ●●● | | ●●● | ●●● | Test: every row removed; ciphertext bound to the mother via AAD |
| **Hash-chained, DB-enforced append-only audit log** | `lib/audit/`, `prisma/sql/` | ● | ●● | | ●●● | ●●● | Test: UPDATE/DELETE rejected by trigger; chain verifies |
| **LLM companion with guardrails**: never diagnoses, never handles a crisis, swappable provider (mock or Claude) | `lib/llm/`, `/mom/chat` | ● | ●●● | ●● | ●● | ●●● | Output guardrail and safe-fallback tests |
| **FHIR R4 export** with verified LOINC codes (EPDS 71354-5, total 99046-5, items 71344-6…71353-7), HAPI round-trip | `lib/fhir/`, console FHIR sheet | ● | ●●● | ●● | ●●● | ● | `ARCHITECTURE.md` §5; HL7 v2 ADT auto-enrol and ABDM path documented |
| **Live demo room**: split screen phone + console, time-travel slider, judge mode, real pipeline | `/demo`, `lib/demo/replay.ts` | ●● | ●● | ● | ●● | | Integration test asserts all 3 persona stories through the real pipeline |
| **Wearable import** (CSV, parsed on-device) | `lib/wearable/` | ● | ● | ● | ● | ●● | Stretch feature; features only uploaded |
| **Offline-first PWA** (service worker, IndexedDB outbox, idempotent sync) | `public/sw.js`, `lib/offline/` | ● | ●●● | ●●● | ●● | | Server de-duplicates by clientId |
| **Pilot plan**: n = 400 enrolled, blinded SCID-5-CV reference, ICMR / CTRI, ~₹580 per mother operating cost (assumption-labelled) | `docs/PILOT_PLAN.md` | | ●●● | ●● | | ●● | Sample-size calculation shown |
| **Radical honesty**: synthetic labels everywhere, EPDS copyright flagged, unvalidated translations marked, costs of early detection published | all docs | | ●● | | ●● | ●●● | 46% of non-episode mothers flagged at least once is disclosed, not hidden |
