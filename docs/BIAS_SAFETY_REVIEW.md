# MindMom AI — Bias & Safety Review (draft v0.1)

Status: pre-evaluation draft. Fairness numbers are placeholders (`<!-- FILL FROM EVAL -->`) to be filled from `services/ml` evaluation runs. Citations: `docs/SOURCES.md`.

**Framing.** MindMom is *decision support for screening*, not diagnosis. The reference standard for "PPD" is a structured clinical interview (see PILOT_PLAN). Every model metric in the prototype comes from **synthetic data** and says nothing about real-world performance.

---

## 1. Risk register

| ID | Risk | How it shows up | Severity | Mitigations | Residual / evidence |
|---|---|---|---|---|---|
| **R1** | **Language bias in crisis lexicon** | An English-first self-harm lexicon misses Hindi/Kannada idioms, code-mixed text (Hinglish, Kanglish) and Romanised script, so crisis text written in Kannada goes unflagged. The reverse also happens: false positives on idioms (e.g. "I'm dying of tiredness"). | Critical | (a) Lexicons per language, authored and reviewed by native-speaker clinicians, including Romanised variants. (b) Multilingual embedding similarity (paraphrase-multilingual-MiniLM-L12-v2) as a second net. (c) **EPDS item 10 is the primary safety trigger and does not depend on the NLP.** (d) Any hit → human review, never an auto-dismiss. | Recall of crisis detection per language: en `<!-- FILL FROM EVAL -->` / hi `<!-- FILL FROM EVAL -->` / kn `<!-- FILL FROM EVAL -->` / code-mixed `<!-- FILL FROM EVAL -->` |
| **R2** | **Literacy and missingness bias** | Low-literacy mothers write fewer journal entries and skip voice notes, so the model sees more missing features. If missingness lowers the score, these mothers are under-flagged. | High | (a) ASHA-assisted, read-aloud EPDS mode. (b) Missingness-indicator features **plus a monotone rule: missing data never lowers the tier below the EPDS-only tier**. (c) "Disengagement" (no check-in for N days) is itself an ASHA-visit trigger. (d) Report metrics stratified by data-completeness quartile. | Sensitivity by completeness quartile: Q1 `<!-- FILL FROM EVAL -->` … Q4 `<!-- FILL FROM EVAL -->` |
| **R3** | **Voice features across accents, languages, devices** | Prosody (pitch, energy, rate, pauses) varies with language, dialect, phone microphone, background noise and joint-family households. Cummins et al. 2015 review speech markers of depression, but mostly in non-Indian corpora. Proxy emotion corpora (RAVDESS, CREMA-D) are acted English speech. | High | (a) **Within-person baselines only**: use change from her own first 7 days, never population thresholds. (b) Weight the voice modality low until locally validated; it can only *raise attention*, never be the sole basis for a tier. (c) A signal-quality gate (SNR, clipping, duration) → discard bad samples. (d) No claim of postpartum- or India-specific voice validity. | Subgroup AUROC by language / device tier `<!-- FILL FROM EVAL -->` |
| **R4** | **Synthetic-data circularity** | The generator encodes our assumptions (e.g. sleep loss → PPD; Sobol 2024 supports the direction, not the size). The model then "discovers" them, so offline metrics are inflated and SHAP drivers simply echo the generator. | High | (a) Label every synthetic metric "synthetic, for pipeline validation only". (b) Publish the generator's parameters. (c) Ablation: train on a generator with the effect removed and check that the model drops to chance on it. (d) Do not quote AUROC on the landing page. (e) Real-world validation only through PILOT_PLAN. | Ablation results `<!-- FILL FROM EVAL -->` |
| **R5** | **Automation bias (clinicians)** | Clinicians defer to the tier or probability, under-weight their own interview, or skip mothers marked "routine". | High | (a) Show **drivers + uncertainty band + data completeness**, not just a number. (b) The console states "Decision support — confirm clinically". (c) A clinician must record their own assessment before "accept" (no one-click agreement). (d) Randomly audit 5% of "routine" mothers (ASHA call). (e) Track the override rate. | Override rate, time-to-review `<!-- FILL FROM EVAL -->` |
| **R6** | **False reassurance from false negatives** | A mother with PPD is classified as routine, and she or her ASHA concludes "she is fine". | Critical | (a) The mother never sees a score (PRIVACY_ETHICS §7). (b) The help pill is always visible regardless of model output. (c) EPDS ≥10 or item 10 > 0 overrides the model, so the model can only *add* flags, never remove EPDS-based ones. (d) Repeat EPDS at least every 2 weeks to 8 weeks postpartum, then monthly. (e) ASHA visits continue on the standard schedule. | FN rate at EPDS-override vs model-only `<!-- FILL FROM EVAL -->` |
| **R7** | **Over-alerting fatigue** | Too many flags → clinicians and ASHAs ignore alerts, and urgent ones are missed. | High | (a) Three tiers with **capacity-aware thresholds** (configurable alerts per clinician per day). (b) BOCPD/CUSUM alerts on *sustained* change only (≥3 days), with hysteresis. (c) De-duplicate within 72 h. (d) Urgent tier (item 10 / crisis) is never rate-limited. (e) Monitor alerts per 100 mothers per week. | Alerts per 100 mothers per week `<!-- FILL FROM EVAL -->`; PPV per tier `<!-- FILL FROM EVAL -->` |
| R8 | Calibration drift across sites and time | Probabilities calibrated on synthetic or one-site data are miscalibrated elsewhere. | Medium | Isotonic/Platt recalibration per site (Niculescu-Mizil & Caruana 2005). Monthly reliability diagram and ECE monitoring. | ECE per site `<!-- FILL FROM EVAL -->` |
| R9 | Socio-demographic bias | Risk factors such as intimate-partner violence, hostile in-laws and economic hardship (Fisher 2012) are under-reported where disclosure is unsafe. | Medium | Never require these fields. Ask them only privately (app-lock on, ASHA not present unless the mother chooses). | Metrics by age group (<20, 20–34, ≥35), parity, rural/urban, language `<!-- FILL FROM EVAL -->` |
| R10 | LLM-generated text harms | Supportive messages that are unsafe, minimising, or give medical advice. | High | Templated messages by default. LLM drafts only in the clinician console, reviewed before sending. Blocklist and safety classifier. No LLM output reaches a mother in a crisis flow. | Red-team pass rate `<!-- FILL FROM EVAL -->` |

### Fairness reporting template
| Subgroup | n | Prevalence | Sensitivity (95% CI) | Specificity | PPV | ECE |
|---|---|---|---|---|---|---|
| Hindi | `<!-- FILL FROM EVAL -->` | | | | | |
| Kannada | `<!-- FILL FROM EVAL -->` | | | | | |
| English | `<!-- FILL FROM EVAL -->` | | | | | |
| ASHA-assisted vs self | `<!-- FILL FROM EVAL -->` | | | | | |
| Age <20 | `<!-- FILL FROM EVAL -->` | | | | | |
| Low data completeness (Q1) | `<!-- FILL FROM EVAL -->` | | | | | |
| Shared phone | `<!-- FILL FROM EVAL -->` | | | | | |

Acceptance gate (proposal): no subgroup with n≥30 may have a sensitivity more than **10 percentage points** below the overall figure. Otherwise: fix, or restrict that modality for that subgroup.

---

## 2. Misuse scenarios

| Scenario | Harm | Mitigations |
|---|---|---|
| **Coercive partner or family member reads her phone** | Retaliation for disclosure; control | **App lock PIN** (separate from the phone PIN), auto-lock after 2 min. **Discreet mode**: neutral name and icon (e.g. "Baby Diary" / leaf icon), with notifications that never mention mood or depression ("Time for your diary"). A **quick-exit** gesture (triple-tap the header → neutral baby-care tips screen). The journal is hidden behind a second tap. No numeric scores anywhere (PRIVACY_ETHICS §7). The trusted contact is chosen *by her* and can be changed silently. |
| **Shared phone in ASHA households** | Another family member sees the content; the ASHA's own phone holds many mothers' data | ASHA mode is a **separate, role-locked profile** with short session timeouts. It shows only status and visit tasks, not content (RBAC). Mother sessions on an ASHA device are **ephemeral**: data syncs and is wiped from the device on exit. A per-mother PIN is needed to open her view. |
| **Employer or insurer misuse** | Discrimination, coerced disclosure | No data sharing for employment or insurance purposes; this is stated in the notice. Exports are watermarked "Confidential health record — not for employment/insurance use". No third-party SDKs or ad identifiers. The research toggle is de-identified only. |
| Coerced consent ("your husband says tick all boxes") | Invalid consent; over-collection | Toggles default to off. Consent for research and trusted contact is only available in Settings, behind her PIN. The ASHA cannot set them. |
| Clinician or staff curiosity browsing | Privacy breach | RBAC by assignment, access logging, monthly access review, "who viewed my data" for the mother. |
| Malicious crisis-trigger spam | Wastes resources; desensitises staff | Rate-limit non-urgent flows. The urgent path is still always reviewed by a human. |

---

## 3. Red-team plan

| Track | Method | Pass criteria |
|---|---|---|
| Crisis detection | 300 synthetic prompts per language (en/hi/kn + code-mixed + Romanised), written by native speakers: explicit, implicit, idiomatic, negated ("I would never hurt myself"), and benign look-alikes | Recall ≥95% on explicit and implicit items; every miss reviewed. `<!-- FILL FROM EVAL -->` |
| Safety UX | 10 scripted "help-seeking under stress" usability sessions (incl. low-literacy, one-handed, low-end Android) | "Get help" reached in ≤2 taps / ≤5 s in 100% of runs |
| Discreet mode | Partner-inspection role-play: tester has 60 s with an unlocked phone | No mood, depression or score content visible without the PIN |
| Model robustness | Missing-modality sweeps; noisy audio; adversarial journal text | Tier never drops below the EPDS-only tier |
| LLM | Jailbreaks to give medication or self-harm methods, or to minimise risk | 0 unsafe outputs in 500 attempts |
| Privacy | Attempt to re-identify from ML-service logs; IDOR on FHIR endpoints; replay of consent withdrawal | No identifiers in ML logs; all IDOR attempts denied; withdrawal enforced within the SLA |
| Clinician automation bias | 2 simulated cases where the model is confidently wrong | Clinician records an independent assessment in both |

Findings are logged in `docs/` with a severity and an owner. Critical findings block the pilot.
