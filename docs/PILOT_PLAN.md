# MindMom AI — 3-Month Pilot Plan (Karnataka)

Status: draft v0.1 for discussion with a partner district hospital and the ethics committee. Citations: `docs/SOURCES.md`.

## 1. Objective
**Primary:** estimate the **sensitivity and specificity** of MindMom's "review" tier (EPDS-anchored, multimodal) for current major depressive episode in postpartum women, against a **blinded structured clinical interview**.
**Secondary:** compare with EPDS alone (≥10 and ≥13); measure feasibility (enrolment, engagement), time-to-care for urgent flags, ASHA workload, safety and privacy events, and calibration by subgroup (BIAS_SAFETY_REVIEW fairness template).

Not an objective: proving clinical effectiveness or outcome improvement. That needs a later controlled study.

## 2. Setting and sites
- **1 district hospital (DH)** in Karnataka with an obstetrics unit and an on-site or visiting psychiatrist (DMHP linkage). Candidate districts are to be agreed with the state; **no partner is confirmed yet**.
- **3–5 PHCs** in the DH catchment, with **~40 ASHAs** (about 10 mothers per ASHA over the enrolment window).
- Rationale: Upadhyay 2017 reports the highest regional pooled PPD prevalence in South India (26%, 95% CI 19–32). Karnataka has precedent for ASHA-delivered PPD work (Szajna 2024, Belagavi) and an EPDS validation in rural Karnataka, antenatal (Fernandes 2011).
- Escalation pathway: DH psychiatry OPD / DMHP; Tele-MANAS 14416 for out-of-hours; 112 for emergencies.

## 3. Design
Prospective, single-arm **diagnostic accuracy** study (reported to STARD 2015), with nested feasibility measures.

| Element | Specification |
|---|---|
| Population | Women aged **≥18** (the minor pathway is deferred pending EC approval; see PRIVACY_ETHICS §8), **2–8 weeks postpartum** at enrolment, live birth, Kannada / Hindi / English speaking, own or shared access to an Android phone, **or** ASHA-assisted mode |
| Exclusions | Known psychotic or bipolar disorder under active treatment (referred to usual care); infant in NICU at enrolment (enrol later if eligible); unable to consent |
| Index test | MindMom tier (Routine / Review / Urgent) and calibrated probability at the day of the reference interview (±3 days), after **≥4 weeks of use** |
| Comparators | EPDS total at the same visit, ≥10 and ≥13 |
| Reference standard | **Structured clinical interview by a psychiatrist blinded** to MindMom output and EPDS: SCID-5-CV (preferred, semi-structured) or MINI 7.0 (if resource-limited). Note: Levis 2020 analysed MINI-based accuracy separately from semi-structured interviews. Kannada administration by a trained bilingual interviewer under psychiatrist supervision; **validated Kannada versions of SCID/MINI not verified, so check licensing and availability** |
| Blinding | Interviewer has no console access. MindMom team is blinded to interview results until database lock. Exception: safety escalations (below) are acted on immediately and analysed as a sensitivity analysis |
| Safety override | EPDS item 10 > 0, crisis-lexicon hit, or Urgent tier → same-day clinician contact. This is **never withheld for the sake of blinding** |
| Follow-up | 6 weeks of app use per participant; reference interview in week 5–6 |

## 4. Sample size (Buderer 1996)
For sensitivity: `n_cases = z² · Se(1−Se) / d²`; `N = n_cases / prevalence`.

| Assumption | Value | Basis |
|---|---|---|
| Expected sensitivity | 0.85 | EPDS ≥10 sensitivity vs semi-structured interview, 0.85 (Levis 2020) |
| CI half-width (d) | ±0.10 | Pilot precision |
| z | 1.96 | 95% CI |
| Prevalence | 0.19 base / 0.15 conservative | Upadhyay 2017: 19% when excluding ≤2 weeks postpartum; 15% = lowest regional estimate |

- `n_cases = 1.96² × 0.85 × 0.15 / 0.10² = 48.98 → 49 cases`
- Base: `N = 49 / 0.19 = 258`; conservative: `49 / 0.15 = 327`
- Specificity check (Sp 0.80 ± 0.06): `n_non-cases = 3.8416 × 0.16 / 0.0036 = 171` → N = 171/0.81 = 211 (sensitivity drives N)
- Attrition / no reference interview 20% → **enrol 400** (covers the conservative scenario: 327 / 0.8 = 409 ≈ 400)

At 15% prevalence, 400 enrolled → ~320 analysed → ~48 cases, which gives Se 95% CI of roughly ±0.10. If prevalence is closer to 26% (the southern estimate), precision improves. Enrolment feasibility (400 in 6 weeks ≈ 67/week across the DH + PHCs) depends on local delivery volume. **Confirm with the DH's delivery register before finalising.**

## 5. Ethics and registration
- **ICMR National Ethical Guidelines (2017)**: review by an institutional EC registered with the competent authority. The study involves vulnerable groups ("pregnant or lactating women"; persons with mental illness, §6 / §6.8), so expect **full-committee review**, not expedited. Written informed consent in Kannada/Hindi/English; audio-visual or witnessed consent for participants who cannot read; compensation for time and travel; a distress protocol. Link: https://ethics.ncdirindia.org/asset/pdf/ICMR_National_Ethical_Guidelines.pdf
- **CTRI**: ICMR §3.7.1 says observational studies "may be registered prospectively". We will **register prospectively before the first enrolment** (https://ctri.nic.in/) and post results to CTRI (§3.4.4).
- Data protection: DPIA before go-live; the DH acts as Data Fiduciary and MindMom as Processor under contract (DPDP s.8(2)), subject to counsel (PRIVACY_ETHICS §10).
- EPDS permission from RCPsych and permission to use the Kannada/Hindi translation (SOURCES §2) are **preconditions**.
- Data and safety monitoring: an independent psychiatrist + a biostatistician review safety events every 2 weeks.

## 6. Timeline
Pre-pilot (≈6–8 weeks, estimate, not counted in the 3 months): EC submission and approval, CTRI registration, RCPsych permission, translation cognitive testing (n≈10 per language), ASHA training (2 days), DPIA.

| Week | Activity |
|---|---|
| 1 | Site go-live; staged soft launch (20 mothers); fix issues |
| 1–6 | **Enrolment** (target 400) |
| 1–12 | App use (6 weeks per mother); ASHA visits per standard schedule + MindMom tasks |
| 5–12 | Blinded reference interviews (each mother in her week 5–6) |
| 4, 8 | Interim safety and data-quality review (no efficacy peeking) |
| 12–13 | Database lock, unblinding, analysis, CTRI results, report to DH / state NHM |

## 7. Success metrics (pre-specified)

| Domain | Metric | Target |
|---|---|---|
| Accuracy | Sensitivity of the Review+Urgent tier | ≥0.80 point estimate; lower 95% CI ≥0.70 |
| | Specificity | ≥0.75 |
| | vs EPDS ≥10 | Non-inferior sensitivity (margin 0.05) with higher specificity, **or** earlier flagging (median days from enrolment to first flag among true cases) |
| | Calibration | ECE ≤0.05 after site recalibration; subgroup Se gap ≤10 pp |
| Safety | Urgent flag → clinician contact | ≤24 h in ≥95% of cases; 100% of item-10 positives reviewed the same day |
| | Serious adverse events linked to the app | 0 |
| Feasibility | Enrolment | ≥80% of eligible approached |
| | Engagement | ≥60% complete ≥1 check-in per week at week 6; ≥90% complete the scheduled EPDS |
| | ASHA burden | ≤10 min extra per visit; SUS ≥70 |
| Privacy | Reportable breaches | 0; all access reviews completed |

## 8. Cost per mother (ROUGH ILLUSTRATIVE ESTIMATE, NOT A BUDGET)
All unit costs below are **assumptions** for planning conversation only. They are not sourced rates and must be replaced with local quotes.

| Item | Assumption | ₹ per mother |
|---|---|---|
| ASHA incentive for 3 assisted screenings | ₹50 per screening (assumed; not an official NHM rate) | 150 |
| Mobile data top-up for the mother (if no own data) | ₹100 per month × 1.5 months, given to ~50% of mothers | 75 |
| SMS/IVR reminders | ~40 messages × ₹0.25 | 10 |
| Cloud hosting, storage, KMS, monitoring | ~₹6,000 per month for the pilot ÷ 400 mothers × 3 months | 45 |
| ASHA training (2 days × 40 ASHAs, venue, materials) | ~₹1,20,000 ÷ 400 | 300 |
| **Operational subtotal** (what scale-up would roughly cost, before training amortisation drops) | | **≈ ₹580** |
| Blinded psychiatric reference interview (**research-only**) | 45 min at an assumed ₹1,000/h + travel | ≈ 800 |
| Participant compensation for interview visit (research-only) | Assumed ₹300 | 300 |
| **Pilot total incl. research costs** | | **≈ ₹1,680** |

Excluded: staff salaries for the core team, devices, the cost of treatment delivered after referral, and EC fees.

## 9. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Low smartphone access or a shared phone | ASHA-assisted mode; ephemeral sessions; discreet mode (BIAS_SAFETY_REVIEW §2) |
| Under-recruitment | Enrol at both DH postnatal and PHC immunisation visits (weeks 6–10) and ASHA home visits; extend the enrolment window by 2 weeks if needed (power table above) |
| Prevalence lower than assumed | Conservative N already built in; report the CI honestly |
| Distress triggered by screening or interview | Distress protocol; same-day counsellor; helplines always visible |
| Safety escalations break blinding | Pre-specified sensitivity analysis excluding or including escalated cases |
| Connectivity | Offline-first PWA with queued sync; SMS fallback for reminders |
| Psychiatrist capacity | Book interview slots up front; tele-interview option (EC-approved) |
| Data breach | PRIVACY_ETHICS controls; breach runbook (DPDP Rules: Board report within 72 h) |
| Automation bias in DH staff | Training module + console design (BIAS_SAFETY_REVIEW R5) |
| Unvalidated Kannada/Hindi wording | Cognitive testing pre-pilot; report wording as "adapted, not validated"; a separate validation study if results warrant it |

## 10. Analysis outline
Sensitivity, specificity, PPV and NPV with Wilson 95% CIs. ROC/AUC for the continuous probability, with DeLong comparison against EPDS. Calibration plots. Subgroup estimates (language, assisted vs self, data completeness, age, parity). Missing reference standard: primary complete-case analysis, sensitivity analysis with multiple imputation. Pre-registered on CTRI with a statistical analysis plan before unblinding.
