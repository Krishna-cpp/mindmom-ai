# MindMom AI

**Listening between the visits.** MindMom is a continuous, private, multimodal screening prototype for postpartum depression (PPD) in India. It never diagnoses. It flags mothers who may need support to their care team in time, and it keeps a crisis pathway that never depends on the AI.

> Code Red '26 · BMSIT&M · **Unisys Problem Statement 10**
> ⚠️ **Prototype. All model numbers come from synthetic data and are not clinically validated.** In an emergency call **112**. Tele-MANAS (free, 24×7): **14416** / 1800-89-14416.

The landing page opens on an adaptive Three.js lake from the team design. The mother app adds a particle companion driven by the real chat and recorder state. The signed demo roles use the same Postgres workflows for check-ins, consent, alerts, follow-ups and appointments.

| Landing | Mother companion | Clinician explanation |
|---|---|---|
| ![Landing hero](deck/screens/landing.png) | ![Mother companion](deck/screens/companion.png) | ![Clinician view of Meera alert reasons](deck/screens/why-flagged.png) |

Select **Start the 3-minute tour** on the landing page or in `/demo`. Open `/evidence` for the reported evaluation, `/how-it-works` for the screening and safety paths, and `/status` for the implemented and simulated features. The [backup video](deliverables/MindMom_demo.mp4) and [Round 1 deck](MindMom_CodeRed26_Round1.pptx) use the new interface. See the [visual comparison](docs/visual-compare/team-ui/README.md) and [live script](docs/DEMO_SCRIPT.md).

## Quick start (one command)

Needs **Node 20+**, **pnpm 9** and **Python 3.11**. Docker is not needed.

> **Windows:** clone to a short path (e.g. `C:\src\mindmom`). Embedded Postgres keeps its files deep inside `node_modules`, and a long checkout path exceeds the 260-character MAX_PATH limit (`extension "plpgsql" is not available`). `pnpm start:all` detects this and stops with a clear message.

```bash
pnpm install
pnpm start:all # .env with fresh keys → local Postgres :54329 → schema + audit trigger → demo seed → ML :8000 → web :3000
```

Open `http://localhost:3000`. Choose **Demo access** at `/signin` for a Mother, Clinician, ASHA, Family, or Admin session. The Mother option opens a seeded demo profile. Explore two roles simultaneously using separate browser profiles because each profile has one session cookie.

| Route | Surface |
|---|---|
| `/mom` | mother PWA |
| `/mom/companion` | Saathi companion with voice features and chat |
| `/clinic` | clinician console |
| `/asha` | ASHA mode |
| `/family` | linked family support requests |
| `/admin` | aggregate activity and audit |
| `/demo` | live demo room |
| `/demo/tour` | three-minute guided demo |
| `/evidence`, `/how-it-works`, `/status` | judge reference pages |

See [feature status](docs/FEATURE_STATUS.md) for what is implemented or simulated, [integration](docs/INTEGRATION.md) for service setup, and [API contracts](docs/API_CONTRACTS.md) for requests and responses.

**ML service:** `pnpm start:all` sets it up by itself. It finds Python 3.10–3.12, creates `services/ml/.venv`, installs the runtime-only dependencies once (about 2–3 minutes on first run), and serves the **committed model artifacts** (`services/ml/artifacts/v0.1.0`) on :8000. Nothing is retrained. This runs in parallel, so the web app is usable before ML is ready. On a fresh clone (measured): web ready in **34 s**, ML ready in **175 s**.
Without Python, it prints a warning and carries on: the safety layer, crisis flow and demo replay (precomputed by the same model) all work.

To retrain and regenerate the reports (optional):
```bash
cd services/ml && .venv/Scripts/pip install -r requirements.txt   # full deps incl. matplotlib/pytest (macOS/Linux: .venv/bin/pip)
make all          # synth → train → safety classifier → eval report → demo personas (mingw32-make on Windows)
```

Useful commands:
```bash
pnpm --filter web test        # unit + integration + red-team (needs Postgres from `pnpm start:all` or `pnpm --filter web localdb`)
pnpm --filter web redteam     # regenerates tests/redteam/RESULTS.md
pnpm --filter web demo:reset  # reset demo: 60-mother cohort + Ananya / Meera / Lakshmi
cd services/ml && python -m pytest -q
```

## Deploy (free tiers: Render + Neon)

1. **Database:** create a free project on [Neon](https://neon.tech). Copy the **pooled** connection string (it becomes `DATABASE_URL`) and the **direct** one (`DIRECT_URL`).
2. **App:** in [Render](https://render.com), go to **New → Blueprint**, pick this repo, and it reads `render.yaml`. That creates two free web services: `mindmom-ml` (FastAPI, serving the committed model) and `mindmom-web` (Next.js).
3. When prompted, paste `DATABASE_URL` and `DIRECT_URL`, and set `ML_SERVICE_URL` to the ML service's URL (e.g. `https://mindmom-ml.onrender.com`). Render generates `MASTER_KEY_B64` and `SESSION_SECRET`.
4. On the first start, the web service applies the schema and the audit trigger, then seeds the demo (60-mother cohort plus Ananya, Meera and Lakshmi).

Free Render instances sleep after about 15 minutes idle, and the first request then takes about a minute. Open the site a few minutes before judging. The web app runs as one long-lived Node process (not serverless), so live alerts (SSE) reach the clinician console.

## What makes it different

1. **Personal-baseline drift detection.** Each mother is compared to *herself* using rolling z-scores, CUSUM and Bayesian online change-point detection (BOCPD) across mood, sleep, voice and language. On the synthetic test set it flags gradual declines a median **17 days earlier** than an EPDS ≥ 13 rule. Adding drift raises specificity from 0.851 to 0.900 at the same sensitivity.
2. **Privacy by architecture.** Voice prosody is extracted in the browser, and only a small numeric vector is uploaded; raw audio never leaves the phone. The mother can see exactly what was sent ("What left my phone").
3. **A hard-wired safety layer, independent of the model.** The multilingual lexicon (English, Hindi, Hinglish, Kannada and romanised Kannada, including third-person reports) is supplemented by an ML classifier and an LLM judge. EPDS item 10 > 0, detected crisis language or an urgent help request opens immediate help, including offline. The server creates an urgent clinician alert with a 15-minute SLA when it receives the trigger.
4. **ASHA mode** for shared phones, low literacy and patchy networks: per-mother PIN, read-aloud prompts, an offline outbox, and assignment-scoped access.
5. **Explainability clinicians can use.** Calibrated probability with a confidence band, plain-language SHAP reasons, consented evidence snippets and an EPDS heat-row. Mothers never see a score.

## Results (synthetic test set; see `docs/MODEL_CARD.md`)

| | AUROC | Sensitivity | Specificity | Brier |
|---|---|---|---|---|
| LightGBM, late fusion + calibration | 0.969 | 0.914 | 0.921 | 0.032 |
| Logistic-regression baseline | 0.967 | 0.917 | 0.894 | 0.033 |

**Ablation** (AUROC → specificity at sensitivity ≈ 0.90):

| Feature set | AUROC | Specificity |
|---|---|---|
| EPDS only | 0.938 | 0.805 |
| + text | 0.944 | 0.840 |
| + voice | 0.946 | 0.851 |
| **+ drift** | **0.964** | **0.900** |
| all | 0.971 | 0.925 |

**Crisis red-team** (`tests/redteam/RESULTS.md`):

| Set | Recall | Notes |
|---|---|---|
| Frozen holdout v2, lexicon | 94.1% | |
| Frozen holdout v2, lexicon + classifier | 100% (17/17) | specificity 100% |
| Third-person holdout v3, lexicon | 94.7% | up from 36.8% before the fix; inspected before the fix, so optimistic |

**The costs, published openly:** 46% of non-episode mothers are flagged Elevated at least once over 12 weeks. Two subgroup gaps over 5 points are flagged: age-band sensitivity and literacy specificity. See `docs/BIAS_SAFETY_REVIEW.md`.

## Architecture

```mermaid
flowchart LR
  Mom["Mother PWA<br/>on-device voice features"] --> API["Next.js API<br/>RBAC · zod · safety layer"]
  ASHA["ASHA mode<br/>offline outbox"] --> API
  API --> DB[("Postgres<br/>AES-GCM fields · hash-chained audit")]
  API <--> ML["FastAPI ML<br/>LightGBM · SHAP · BOCPD/CUSUM"]
  API <--> LLM["LLM (mock / Claude)<br/>guardrails + redaction"]
  API -- SSE --> Clinic["Clinician console"]
  API -- FHIR R4 --> HAPI["HAPI FHIR"]
```

Full diagrams (data flow, emergency sequence, deployment) and the FHIR, HL7 v2 and ABDM path are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Repository map

| Path | What |
|---|---|
| `apps/web` | Next.js 15: `/`, `/mom`, `/clinic`, `/asha`, `/demo`, `/crisis` and the API (`app/api`). Libraries live in `lib/` (safety, escalation, llm, crypto, audit, access, audio, fhir, demo) |
| `services/ml` | Synthetic generator, features, drift, models, explanations, eval, crisis classifier, FastAPI |
| `packages/shared` | zod contracts shared by web and ML |
| `config/helplines.json` | Helpline numbers with a last-verified date (the only place they live) |
| `tests/redteam` | Crisis red-team: dev set and frozen holdouts, plus `RESULTS.md` |
| `docs/` | Model card, architecture, privacy and ethics (DPDP/GDPR/HIPAA), bias and safety review, pilot plan, demo script, deck outline, sources, design notes |
| `JUDGING_MAP.md` | Each feature mapped to a judging criterion |

## Honesty notes
- **Synthetic data.** The model is only as good as the simulator. The pilot plan (`docs/PILOT_PLAN.md`) describes a prospective validation against a blinded SCID-5-CV interview.
- **EPDS copyright.** The EPDS is © Royal College of Psychiatrists, and deployment needs written permission. Its text is isolated in `apps/web/content/epds.ts`. The Hindi and Kannada wording is a working translation and is **not validated**.
- **Unreviewed Indic phrasing.** The Hindi and Kannada crisis phrasing was written by the team and needs review by native-speaker clinicians.
- **Prototype alignment, not certification.** The privacy controls are mapped to the DPDP Act 2023 and Rules 2025, GDPR and HIPAA; a built-or-proposed status for each is in `docs/PRIVACY_ETHICS.md` §0.

## Licence and sources
All statistics, codes (LOINC 71354-5, 99046-5, 71344-6…71353-7) and dataset or library licences are cited in [`docs/SOURCES.md`](docs/SOURCES.md).
