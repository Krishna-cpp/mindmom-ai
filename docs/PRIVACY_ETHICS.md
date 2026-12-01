# MindMom AI — Privacy & Ethics (draft v0.1)

> **Scope and status.** This document records how the MindMom prototype is *designed to align* with India's DPDP Act 2023 and DPDP Rules 2025, with GDPR and with HIPAA principles. It is **not legal advice and not a certification of compliance.** The DPDP Rules' main obligations (Rules 3, 5–16, 22, 23) come into force 18 months after the Gazette of 13 Nov 2025, i.e. around May 2027 (SOURCES §6). We build to them now. Every section number below was read in the Gazette text on 2026-12-01; see `docs/SOURCES.md` §6 for URLs and quotes.

## 0. Implementation status in this prototype

This document describes the target design. The table below says which controls the code actually implements today.

| Control | Status | Where |
|---|---|---|
| Layered consent (8 scopes), versioned, append-only, revocable; storage gated by consent | **Built, tested** | `lib/consent.ts`, onboarding, `/mom/privacy` |
| Consent as FHIR `Consent` resource | **Built** (in export bundle) | `lib/fhir/resources.ts` |
| Raw audio never leaves the device; only the prosody vector does | **Built, tested** | `lib/audio/` |
| Field-level AES-256-GCM envelope encryption; per-mother DEK; AAD bound to mother | **Built, tested** | `lib/crypto/` |
| Delete-my-data: hard delete of all rows, which destroys the DEK (crypto-shred), plus FHIR deletion | **Built, tested** (DB); FHIR delete runs when FHIR is enabled | `DELETE /api/mothers/:id` |
| Pseudonymous IDs to the ML service and FHIR | **Built** | `lib/services/scoring.ts`, `lib/fhir/` |
| Free text to ML used transiently, never stored or logged there | **Built** (per ML service contract) | `services/ml/api` |
| RBAC: mother / ASHA / counselor / clinician / admin | **Built** (route-level) | `lib/rbac/` |
| Hash-chained audit log, UPDATE/DELETE blocked by DB trigger; every staff view logged | **Built, tested** | `lib/audit/`, `prisma/sql/` |
| De-identification (phones, emails, IDs, known names) before any external LLM call | **Built, tested** | `lib/llm/redact.ts` |
| LLM disabled by default (mock provider) | **Built** | `lib/llm/index.ts` |
| Mother never sees a numeric score or tier | **Built** (mother API returns none) | `GET /api/mothers/:id` |
| Discreet mode (neutral app name) | **Built** (flag stored; UI in mother app) | onboarding |
| Per-mother PIN on shared ASHA devices (scrypt) | **Built** | `lib/crypto` `hashPin` / `verifyPin`, `/asha` |
| Daily anchoring of the audit head hash to WORM storage | Proposed | — |
| "Who viewed my data" view for the mother | Proposed (data exists in audit log) | — |
| Data export (FHIR JSON + PDF), correction, nominee, grievance UI | Proposed (FHIR bundle exists for staff) | — |
| App-lock PIN, quick-exit gesture | Proposed | — |
| Retention auto-purge jobs (§4 periods) | Proposed | — |
| TLS | Deployment concern (local dev is http) | — |

## 1. Data inventory and flows

| Data | Collected where | Leaves device? | Stored as | Purpose |
|---|---|---|---|---|
| EPDS answers (10 items + total) | Mother PWA / ASHA mode | Yes (encrypted) | `QuestionnaireResponse` (LOINC 71354-5) | Screening |
| Daily check-in (mood, sleep hours, energy) | Mother PWA | Yes | Observation rows | Trend / change-point detection |
| Text journal | Mother PWA | **Only if the "journal analysis" toggle is on** | Ciphertext + on-server derived features (sentiment, crisis-lexicon hits) | Language markers, crisis detection |
| Voice | Mother PWA microphone | **Raw audio never leaves the device.** Only a 12–24-number prosody vector (Meyda: RMS, ZCR, spectral centroid/flatness, pitch proxy, pause ratio) | Numeric vector | Prosody trend |
| Transcript | Optional on-device STT | Only if the "transcripts" toggle is on | Ciphertext | Clinician context |
| Wearable (sleep, steps, HR) | Health Connect / HealthKit export | If the toggle is on | Daily aggregates only | Sleep features |
| Snippets shared with clinician | Mother selects | If the toggle is on, per snippet | Ciphertext | Care |
| Trusted contact | Mother enters | Yes | Name + phone (encrypted) | Crisis outreach (with consent) |
| Identity | Phone OTP; optional ABHA | Yes | `Patient` + pseudonym map | Account, linkage |

ML service input: **pseudonymous ID + feature vectors only** (no name, phone, ABHA, free text). The pseudonym→identity map lives in a separate key-isolated table.

## 2. Consent design

**Principles:** layered (a short card → "more detail" sheet → full notice), **granular**, **just-in-time**, **versioned**, **revocable with one tap**, offered in **English, Hindi and Kannada**. Hindi and Kannada are both Eighth-Schedule languages, as DPDP s.6(3) requires.

| Toggle | Default | When asked | Can the app work without it? |
|---|---|---|---|
| 1. Questionnaire (EPDS) + daily check-in | Off until onboarding | Onboarding (core purpose) | No; this is the core service. Declining → "self-help only" mode with helplines |
| 2. Text journal analysis | Off | First journal entry | Yes (journal stays local and unanalysed) |
| 3. Voice features (numeric only) | Off | First "voice note" tap | Yes |
| 4. Transcripts | Off | After voice is on, separately | Yes |
| 5. Wearable data | Off | When a device is connected | Yes |
| 6. Share snippets with my clinician | Off | First time she taps "share" | Yes |
| 7. Research use (de-identified) | Off | Settings only, never in onboarding | Yes; it never affects care |
| 8. Trusted contact may be called in a crisis | Off | Safety plan screen | Yes |

Each grant or withdrawal creates (a) an append-only `consent_event` row `{mother_pseudonym, toggle, version, action, timestamp, channel (self|ASHA-assisted), notice_hash}` and (b) a FHIR **Consent** resource (`status`, `scope=patient-privacy`, `provision.type=permit|deny`, `provision.purpose`, `provision.data` class per toggle, `policyRule` = notice version). When the notice text changes, the version bumps and **affected** toggles are re-confirmed. Withdrawal is as easy as granting (DPDP s.6(4)): the same switch, with no "are you sure" maze. Processing stops "within a reasonable time" (s.6(6)); our target is **≤24 h**, with immediate stop for live pipelines.

**ASHA-assisted consent:** the ASHA reads the notice aloud in the mother's language. The mother confirms on *her* screen (a tap, or a recorded verbal yes logged as `channel=ASHA-assisted`). The ASHA cannot toggle research use or trusted-contact consent on her behalf.

## 3. Minimisation, security, keys

- **On-device first:** audio → features in the browser (Meyda, MIT). Raw audio is held in memory only and discarded after feature extraction.
- **Transport:** TLS 1.2+ (target 1.3), HSTS.
- **At rest:** **AES-256-GCM field-level encryption** for journal text, transcripts, snippets and trusted-contact data. **Per-mother data-encryption key (DEK)** wrapped by a KMS key-encryption key (envelope encryption). The DEK id is stored with each ciphertext. The 96-bit nonce is unique per field-write, and `mother_pseudonym|field|version` is used as AAD.
- **Crypto-shredding:** "Delete my data" destroys the mother's DEK, so all ciphertext, including copies in backups, becomes unreadable. Plaintext rows (IDs, timestamps) are then hard-deleted. Backups age out within 35 days.
- **Pseudonymous IDs** to the ML service; models never see direct identifiers.
- **LLM calls** (if used for supportive phrasing or clinician summaries): send no identifiers; redact names and phone numbers before the call; use a zero-retention / no-training API configuration where the provider offers one. A clinician summary is a draft that the clinician must review.

### RBAC
| Role | Can see | Cannot see |
|---|---|---|
| Mother | Everything about herself; supportive insights | A numeric risk score (by design, §7) |
| ASHA | Her assigned mothers: visit due, "needs a visit / refer" status, EPDS completion | Journal, transcripts, voice vectors, risk probability |
| Counselor | Assigned caseload: tier, trend, shared snippets | Raw journal unless shared |
| Clinician | Assigned patients: tier, calibrated probability, SHAP drivers, EPDS items, shared snippets | Unshared journal and transcripts |
| Admin | Config, audit, de-identified metrics | Any clinical content (break-glass only, dual-approved and logged) |

### Audit log
Append-only, **hash-chained**: `entry_hash = SHA-256(prev_hash ‖ canonical_json(entry))`. Each entry records actor, role, patient pseudonym, action and purpose. The head hash is anchored daily to a write-once store. Every read of clinical content is logged (HIPAA §164.312(b) "Audit controls"). Mothers can see "who viewed my data".

## 4. Retention (proposal)

| Data | Retention | Rationale |
|---|---|---|
| Raw audio | **0** (never persisted) | Minimisation |
| Journal / transcripts | Until she deletes them, or **12 months after last activity** (48 h warning first, as in DPDP Rule 8(2)) | Purpose served (s.8(7)) |
| Voice / feature vectors, check-ins | 24 months after enrolment or 12 months of inactivity | Trend models need ~1 year postpartum |
| EPDS responses, risk tier, care actions (clinical record) | **3 years** after last encounter (**placeholder, confirm with counsel** against medical-record rules) | Clinical accountability |
| Consent events, access and processing logs | **≥1 year** (DPDP Rule 6(1)(e), Rule 8(3)); we propose 3 years | Accountability |
| Research dataset | De-identified only; for the study duration + 5 years per ethics approval | ICMR guidelines / EC |

## 5. Rights and "Delete my data"
In-app: **View my data** (export as FHIR Bundle JSON + PDF summary), **Correct**, **Delete my data**, **Nominate** a person (s.14), and **Grievance** contact (s.8(10), s.13). Response target: ≤30 days (statutory outer limit 90 days per PIB summary of the Rules). Deletion = crypto-shred + hard delete, except records under legal hold (clinical record retention, logs). Those are disclosed on the delete screen.

## 6. Control mapping

| Control | DPDP Act 2023 / Rules 2025 | GDPR | HIPAA (principle) | MindMom implementation |
|---|---|---|---|---|
| Notice | s.5; Rule 3 (standalone notice) | Arts 12–14 | Privacy Rule notice of privacy practices | Layered notice per toggle, versioned, in 3 languages |
| Consent | s.6(1) free, specific, informed…; s.6(3) language; s.6(4) withdrawal; s.6(10) burden of proof | Art 9(2)(a) explicit consent; Art 7 | Authorizations (§164.508) | 8 granular toggles; `consent_event` + FHIR Consent; proof stored |
| Legitimate use (emergency) | **s.7(f)** medical emergency, threat to life | Art 9(2)(c) vital interests | Disclosure to avert a serious threat | Item-10 or crisis-lexicon hit → help sheet + clinician alert; trusted contact only if toggle 8 is on, **or** under s.7(f) when life is at imminent risk (logged, reviewed) |
| Purpose limitation | s.4, s.6(1) "specified purpose" | Art 5(1)(b) | Minimum necessary §164.502(b) | Purpose tag on every data class; research is a separate toggle |
| Minimisation | s.6(1) "limited to … necessary" (telemedicine illustration) | Art 5(1)(c), Art 25 | Minimum necessary | On-device audio; aggregates only; pseudonymous ML |
| Security | s.8(4), s.8(5) | Art 32 | §164.312 access, audit, integrity, transmission | TLS, AES-256-GCM envelope, RBAC, MFA for staff, auto-logoff 15 min |
| Breach | s.8(6); **Rule 7: Board "without delay" + detailed report within 72 h**; affected people "without delay" | Art 33 (72 h), Art 34 | §164.404 ≤60 days | Runbook: detect → contain → DPO decision within 24 h → notify Board and mothers in plain language (3 languages) |
| Retention / erasure | s.8(7), s.8(8); Rule 8 | Art 5(1)(e), Art 17 | Disposal (§164.310(d)) | §4 table; crypto-shred |
| Rights | s.11 access, s.12 correction and erasure, s.13 grievance, s.14 nominate | Arts 15–21 | §164.524 access, §164.526 amendment, §164.528 accounting | In-app rights centre; "who viewed my data" |
| Children | s.9(1) verifiable parental consent; s.9(2) no detrimental processing; s.9(3) no tracking or behavioural monitoring; **Rule 12 + Fourth Schedule Part A(1)** exemption for clinical / mental health establishments and healthcare professionals, limited to providing health services | Art 8 (age 16 default, ISS) | State law on minors | §8 below |
| Significant Data Fiduciary | s.10 DPO, independent auditor, DPIA; Rule 13 annual DPIA and audit | Art 35 DPIA, Art 37 DPO | Risk analysis §164.308(a)(1) | Not notified as an SDF. Voluntarily: DPIA before pilot; named DPO / grievance officer |
| Cross-border (LLM API) | s.16: transfers allowed unless the Government restricts the country by notification; Rule 13(4) localisation for SDF-specified data | Arts 44–49 | BAA with vendors | §9 below |
| Accountability / audit | s.8(1) fiduciary responsible incl. processors; s.8(2) valid contract | Art 5(2), Art 28 | BAAs §164.504(e) | Hash-chained audit; processor DPAs |

## 7. Decision: the mother never sees a numeric risk score

**Decision.** The mother app shows **no probability, score, tier colour or "risk" label**, and that includes her EPDS total. She sees (a) supportive reflections of her own inputs ("You've slept under 5 hours on 4 of the last 7 nights"), (b) gentle suggestions, and (c) the **always-visible "Get help" pill** (Tele-MANAS 14416 / 1800-89-14416, 112, trusted contact). When the system escalates, she is told so plainly ("We've asked Dr. X's team to call you within 24 hours"). Escalations are never hidden from her.

**Why:**
1. *Labelling and nocebo:* a number such as "72% risk" can be read as a diagnosis. A screening output is not a diagnosis; EPDS ≥13 has sensitivity 0.66 against semi-structured interview (Levis 2020, SOURCES §2), so many flags are false positives.
2. *Stigma and coercion:* phones are often shared or inspected (BIAS_SAFETY_REVIEW §2). A visible score can be screenshotted and used against her by family, an employer or an insurer.
3. *False reassurance:* a "low" number after a false negative may stop her seeking help. Help is therefore never gated on a score.
4. *Clinical framing:* calibrated probabilities need clinical context (SHAP drivers, history). They belong in the clinician console with "decision support, not diagnosis" labelling.

She can still request her full record (rights, §5). That export contains EPDS answers and clinician notes; model probabilities are included **with an explanatory cover note**.

## 8. Minor mothers (<18): handling the guardian-consent vs confidentiality tension

DPDP s.2(f) defines a child as under 18, and s.9(1) requires verifiable parental or guardian consent. But a 16- or 17-year-old new mother may face risk *from* her household, and parental access could deter disclosure or cause harm (s.9(2) forbids processing "likely to cause any detrimental effect on the well-being of a child").

**Proposed handling:**
1. **Age gate** at onboarding (DOB). Under 18 → the "minor pathway".
2. **Clinical-establishment route:** deploy minor accounts **only under the participating hospital or mental health establishment as Data Fiduciary**, relying on DPDP Rules Fourth Schedule Part A(1). That exempts s.9(1)/(3) where processing is "restricted to provision of health services to the child … to the extent necessary for the protection of her health". Consequences: core screening and care only; **toggles 2–5 and 7 disabled** (no journal NLP, voice, wearables or research: this avoids "behavioural monitoring" under s.9(3)); questionnaire + check-in + help only.
3. Where the exemption does not apply (e.g. direct-to-consumer download without a facility), require **verifiable guardian consent** (Rule 10). The guardian may be the husband or another lawful guardian; **counsel to confirm**. Guardians get **no content access by default**: consent ≠ access.
4. Confidentiality: the clinician decides disclosure to the guardian case by case, under the clinical duty of care and applicable law (Mental Healthcare Act 2017, POCSO mandatory-reporting duties: **to be reviewed by counsel; not verified here**).
5. The ethics committee must approve the minor pathway separately (ICMR 2017 lists children and pregnant or lactating women as vulnerable; SOURCES §6).

## 9. Cross-border transfer (LLM provider)
DPDP s.16 is a negative-list model: transfer is allowed unless the destination is restricted by notification. DPDP Rule 15 adds that transfers are subject to "such requirements as the Central Government may, by general or special order, specify" about making data available to a foreign State. A Significant Data Fiduciary may additionally face localisation (Rule 13(4)). **Our default:** no personal data is sent to any non-Indian LLM endpoint. Prompts carry **only redacted, de-identified text**, or the LLM is disabled. For the pilot, prefer an India-region deployment. Record the provider, region, retention setting and DPA in the processing register. If any EU resident is processed (unlikely), GDPR Chapter V applies.

## 10. Open items for counsel / EC
- Confirm the Fiduciary model (hospital as Fiduciary, MindMom as Processor?) and the Fourth Schedule reliance for minors.
- Medical-record retention period; Mental Healthcare Act 2017 confidentiality provisions; POCSO reporting.
- EPDS licence from RCPsych (SOURCES §2) and translation permissions.
- Whether the voice prosody vector counts as biometric data in any applicable law.
