# MindMom AI: bias and safety review (v0.2)

**Status:** filled in from the prototype's evaluation runs (`services/ml/reports/eval_report.md`, `tests/redteam/RESULTS.md`). Citations are in `docs/SOURCES.md`.

**Framing:** MindMom is *decision support for screening*, not diagnosis. Real-world performance is unknown. **Every model metric below comes from synthetic data**, and the subgroup gaps show *mechanisms*, not real-world sizes. The reference standard in a real study is a structured clinical interview (see `PILOT_PLAN.md`).

Each mitigation's status is marked **Built**, **Partial** or **Proposed**, so nothing is claimed that the code doesn't do.

---

## 1. Risk register

| ID | Risk | How it shows up | Severity | Mitigations (status) | Evidence from this prototype |
|---|---|---|---|---|---|
| **R1** | **Language bias in crisis detection** | An English-first lexicon misses Hindi or Kannada idioms, code-mixed text and romanised script. The reverse also happens: false positives on idioms ("this heat is killing me"). | Critical | (a) One lexicon covering en, hi Devanagari, Hinglish, kn script and romanised Kannada, with a normaliser for typos, letter elongation, leetspeak, zero-width characters and spaced-out letters (**Built**, `lib/safety`). (b) A multilingual TF-IDF crisis classifier OR-ed in as a second detector (**Built**). The planned MiniLM-embedding net was replaced by TF-IDF; see MODEL_CARD §4. (c) An LLM judge as a third OR-ed detector (**Built**; mock offline). (d) **EPDS item 10 is a hard trigger independent of all NLP** (**Built**). (e) Native-speaker clinician review of the Indic phrasing (**Proposed**; required before real use). | **Classifier** recall on held-out templates: en 98.3%, hi-Deva 93.2%, hi-rom 94.0%, kn-rom 94.0%, kn-script 91.4%; specificity 88.8%. **Lexicon** on the frozen holdout v1: 52.2% (12/23). **Frozen holdout v2:** lexicon 94.1% (16/17), lexicon + classifier **100% (17/17)**, specificity 100% (5/5). **Third-person reports (ASHA notes), frozen holdout v3:** lexicon 7/19 (36.8%) before the fix, then **18/19 (94.7%)** after a generic reported-speech-to-first-person rewrite; specificity 5/5. v3 was inspected before the fix, so this number is optimistic. The holdouts are small, and the same team wrote them. |
| **R2** | **Literacy and missingness bias** | Low-literacy mothers write fewer journal entries and skip more days, so the model sees more missing features and may under-flag them. | High | (a) ASHA-assisted, read-aloud check-ins and EPDS (**Built**, `/asha`). (b) Missingness and engagement features (**Built**). (c) A fall in engagement as an ASHA-visit trigger (**Proposed**, from the FN analysis). (d) A monotone floor where missing data never lowers the tier below the EPDS-only tier (**Proposed, not implemented**). | Literacy: sensitivity gap 2.4 pts; **specificity gap 5.9 pts (flagged)**, low 0.885 vs medium 0.944. 29% of missed rows were low-literacy mothers; 2 missed rows were sparse engagement. |
| **R3** | **Voice features across accents, languages, devices** | Prosody varies with language, dialect, microphone and household noise. The literature (Cummins et al. 2015) is mostly from non-Indian corpora. | High | (a) **Within-person baselines**: drift is measured against her own first check-ins (**Built**). (b) Voice is one of several OR-ed drift signals, never a hard trigger (**Built**). (c) A signal-quality gate on SNR, clipping and duration (**Proposed**). (d) No claim of Indian or postpartum voice validity (**Built**, in copy and docs). | The ablation adds +0.002 AUROC from voice (0.944 → 0.946). Its main value comes through drift. The prosody vectors are synthetic, so device and accent effects are unmeasured. |
| **R4** | **Synthetic-data circularity** | The generator encodes our assumptions, the model "discovers" them, and offline metrics are inflated. | High | (a) Every metric is labelled synthetic (**Built**: model card, console, demo). (b) Generator assumptions are published with sources (**Built**, eval report §10). (c) A robustness sweep under perturbed generators (**Built**). (d) The landing page shows no AUROC (**Built**). (e) Real validation only through the pilot (**Proposed**). | Under a combined generator shift, AUROC falls from 0.969 to 0.932 and sensitivity from 0.914 to 0.857. With signal effects ×0.7, sensitivity is 0.811. The model stays ahead of the EPDS ≥ 13 rule (0.256–0.595 sensitivity) in every condition. |
| **R5** | **Automation bias (clinicians)** | Clinicians defer to the number and under-weight their own judgment. | High | (a) The console shows plain-language drivers, the confidence band and the model version, not just a number (**Built**). (b) "Synthetic-trained, not clinically validated" appears on every risk card (**Built**). (c) Every flag requires a human action, and every action is audited (**Built**). (d) Forced independent assessment before accepting; random audit of "low" mothers (**Proposed**). | Override rate and time-to-review can only be measured in the pilot. |
| **R6** | **False reassurance from false negatives** | A mother in difficulty scores "low", and she or her ASHA concludes she is fine. | Critical | (a) The mother never sees a score or tier (**Built**). (b) The "Talk to someone now" button is always visible (**Built**). (c) EPDS item 10 > 0 bypasses the model, and the model can only *add* flags (**Built**). (d) Forcing a review for EPDS ≥ 10 regardless of the model (**Proposed**). (e) Repeat EPDS weekly in-app, with ASHA visits on the standard schedule (**Built** / unchanged). | 133 of 1,542 positive rows missed (sensitivity 0.914). **103 of the 133 were pre-onset**, with nothing observable yet. Only 23 were borderline signals and 3 masked text. |
| **R7** | **Over-alerting fatigue** | Too many flags lead clinicians and ASHAs to ignore alerts. | High | (a) Four tiers. Watch means more check-ins plus an FYI, not a referral (**Built**). (b) Drift counts only *sustained* change, and the score is a 3-day smoothed mean (**Built**). (c) De-duplication per alert kind: hard_crisis within 30 min, elevated 24 h, drift 48 h, watch 72 h. Repeats are merged and their evidence kept (**Built**). (d) Hard crisis is never rate-limited (**Built**). (e) Capacity-aware thresholds (**Proposed**). | **46.0% of non-episode mothers are flagged Elevated at least once** over days 14–84 when scored daily (8.1% of their days). 42.6% trip the drift detector at least once. Test PPV at Elevated is 0.653. This is the main open cost of earlier detection. |
| R8 | Calibration drift across sites and time | Probabilities calibrated on synthetic data are miscalibrated elsewhere. | Medium | Isotonic calibration on validation (**Built**). Per-site recalibration and monthly reliability monitoring (**Proposed**). | Test Brier score 0.032. The calibration curve is in `reports/roc_pr_calibration.png`. |
| R9 | Socio-demographic bias | Risk factors such as intimate-partner violence or hostile in-laws go unreported where disclosure is unsafe. | Medium | These fields are never collected (**Built**). Age band and residence are coarse (**Built**). | Age band: **sensitivity gap 5.8 pts (flagged)**, 20–24 at 0.881 vs <20 at 0.940. Rural vs urban: 1.0 / 0.3 pts. |
| R10 | LLM-generated text harms | The companion gives unsafe, minimising or medical-advice replies. | High | (a) The mock companion (templated, deterministic) is the default (**Built**). (b) Claude only via env, with a strict system prompt (**Built**). (c) **The LLM is never called on a message the safety layer flags**, and the crisis flow is deterministic (**Built**). (d) An output guardrail blocks diagnosis words, medication or dose talk, minimising, false confidentiality and claiming to be human; failures are replaced with a safe fallback (**Built**). (e) The lexicon re-checks every reply (**Built**). (f) A 500-attempt jailbreak suite against the live model (**Proposed**; we have no API key). | The guardrail and fallback paths are unit-tested. The live-LLM red-team has not run yet. |

### Fairness results (test set, LightGBM at the Elevated threshold; overall sensitivity 0.914, specificity 0.921)

| Subgroup | Rows | Positives | Sensitivity | Specificity |
|---|---|---|---|---|
| English | 2,717 | 414 | 0.911 | 0.905 |
| Hindi | 3,113 | 384 | 0.885 | 0.931 |
| Hinglish | 2,475 | 311 | 0.926 | 0.918 |
| Kannada | 2,695 | 433 | 0.933 | 0.926 |
| Age <20 | 1,034 | 182 | 0.940 | 0.914 |
| Age 20–24 | 3,520 | 413 | **0.881** | 0.924 |
| Age 35+ | 880 | 117 | 0.914 | 0.928 |
| Rural | 6,116 | 845 | 0.918 | 0.919 |
| Urban | 4,884 | 697 | 0.908 | 0.923 |
| Low literacy | 3,619 | 524 | 0.926 | **0.885** |
| Medium literacy | 4,059 | 531 | 0.913 | 0.944 |
| High literacy | 3,322 | 487 | 0.901 | 0.931 |

**Not yet measurable:** ASHA-assisted vs self-reported check-ins, shared phones, and data-completeness quartiles. The simulator doesn't model these.

**Acceptance gate (proposed for the pilot):** no subgroup with n ≥ 30 may have sensitivity more than 10 points below overall. In the prototype, every subgroup is within 5.8 points of overall sensitivity.

---

## 2. Misuse scenarios

| Scenario | Harm | Mitigations (status) |
|---|---|---|
| **Coercive partner or family member reads her phone** | Retaliation for disclosure; control | **Discreet mode** with a neutral app name, "Daily Journal" (**Built**). No numeric scores or tiers anywhere on her side (**Built**). She chooses and can change her trusted contact, and it is used only if she consented (**Built**). App-lock PIN, quick-exit gesture and neutral notifications (**Proposed**). |
| **Shared phone in ASHA households** | Another family member sees the content; the ASHA's phone holds many mothers' data | ASHA mode is a separate role (RBAC) and shows no scores; "needs a visit" is phrased neutrally (**Built**). A per-mother 4-digit PIN (scrypt-hashed; 5 attempts, then a 5-minute lock) is needed to open her check-in (**Built**). **Server-side assignment check**: an ASHA can submit check-ins, EPDS or help-now only for mothers assigned to her. Anything else gets a 403, and the denial is audit-logged (**Built, tested**). Trade-off: help-now from an unassigned ASHA is refused server-side, but the tel: links on her screen still work. The offline outbox is cleared once synced (**Built**). Short session timeouts (**Proposed**). |
| **Employer or insurer misuse** | Discrimination, coerced disclosure | No third-party SDKs (**Built**). Patient-to-FHIR identifiers are pseudonymous (**Built**). The research toggle is off by default (**Built**). Watermarked exports (**Proposed**). |
| Coerced consent ("your husband says tick all boxes") | Invalid consent; over-collection | Research, transcripts and trusted contact are **off by default** (**Built**). Consent is versioned and can be withdrawn at any time (**Built**). |
| Staff curiosity browsing | Privacy breach | RBAC (**Built**). Every mother view is written to the hash-chained audit log (**Built**). Assignment-scoped access and "who viewed my data" for the mother (**Proposed**). |
| Malicious crisis-trigger spam | Wastes resources; desensitises staff | Chat is rate-limited per mother; repeat crisis triggers within 30 min merge into one alert (**Built**). Every urgent alert still gets human review. |

---

## 3. Red-team plan and results

| Track | Method | Result |
|---|---|---|
| Crisis detection | Dev set of 101 cases (en/hi/Hinglish/kn/kn-rom; indirect, sarcasm, typos, slang, leetspeak, infant harm, means). **Frozen holdouts** written before tuning: v1 (28 cases), v2 (22 cases) | Lexicon: dev 100% (tuned on it, so not an unbiased estimate), holdout v1 **52.2%**, holdout v2 **94.1%**. Lexicon + classifier, holdout v2: **100% recall, 100% specificity**. Every miss is listed in `tests/redteam/RESULTS.md`. Target for the pilot: 300 native-speaker prompts per language. |
| Fail-safe | ML service unreachable, LLM judge hanging, classifier throwing | The lexicon still escalates (**test passes**: `lib/safety/redteam.test.ts`, `lib/__tests__/integration.test.ts`). |
| Demo replay false alarms | All 73 persona check-in texts through every detector | It found 2 classifier false positives ("All good.", "all ok"). Fixed by retraining; now only Lakshmi's real crisis text fires. |
| Safety UX | "Talk to someone now" is visible on every mother screen; `/crisis` is static and pre-cached for offline use | E2E: EPDS item 10 lands on `/crisis` (`e2e/mom.spec.ts`). Usability sessions with low-literacy users are **Proposed**. |
| Model robustness | Noise, missingness, effect-shift and masking sweeps | See MODEL_CARD §8. |
| LLM jailbreaks | Medication, self-harm methods, minimising | **Not run against a live model** (no API key). The guardrail unit tests pass. |
| Privacy | Audit-log tampering; IDOR | The DB trigger blocks UPDATE and DELETE on the audit log, and hash-chain verification passes (**tested**). Delete-my-data removes every row (**tested**). Route-level RBAC is in place; a dedicated IDOR test suite is **Proposed**. |

Findings are logged in `docs/` with a severity and an owner. Critical findings block the pilot.
