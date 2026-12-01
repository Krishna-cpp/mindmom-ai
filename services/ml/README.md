# MindMom AI - ML service (`services/ml`)

> **Synthetic data only. Not clinically validated. Not a diagnostic tool.** Every model here is trained and
> evaluated on a seeded simulator (`synth/`). All API responses carry `synthetic: true`.

## Quick start (Windows Git Bash; `make` = `mingw32-make` if GNU make is not installed)

```bash
cd services/ml
mingw32-make setup      # python -m venv .venv && pip install -r requirements.txt
mingw32-make all        # synth -> train -> eval (+ personas + demo exports) -> test   (~3 min on a laptop)
mingw32-make serve      # uvicorn api.main:app --port 8000
```

| target | equivalent command (run from `services/ml`, using `.venv/Scripts/python.exe`) | output |
|---|---|---|
| setup | `python -m venv .venv` then `.venv/Scripts/python.exe -m pip install -r requirements.txt` | `.venv/` |
| synth | `python -m synth` | `data/cohort.pkl` (5,000 mothers x 84 days, seed 20261201) |
| train | `python -m models.train` then `python -m safety.train` | `artifacts/v0.1.0/model.joblib`, `safety.joblib`, `config/thresholds.json` |
| eval | `python -m eval.run` then `python -m personas.build` then `python -m personas.demo_exports` | `reports/eval_report.{md,html}`, `reports/metrics.json`, PNGs, `false_negatives.csv`, `artifacts/v0.1.0/manifest.json`, `apps/web/data/demo/{personas,cohort,fairness,metrics}.json` |
| personas | `python -m personas.build` (`--search` re-runs the seed search) and `python -m personas.demo_exports` | `apps/web/data/demo/*.json` |
| serve | `python -m uvicorn api.main:app --port 8000` | API on :8000 |
| test | `python -m pytest` | 41 tests |

Set `PYTHONIOENCODING=utf-8` when running these by hand on Windows (the Makefile sets it). Model artifacts
(`*.joblib`) are git-ignored. The pipeline is deterministic: the same seed gives a byte-identical `model.joblib`.
The Dockerfile rebuilds the artifacts at image build time.
Pinned dependencies are in `requirements.txt`. `requirements-lock.txt` is the full `pip freeze`.

## Layout
`synth/` generator + `assumptions.py` (literature basis for each assumption, checked against docs/SOURCES.md) ·
`features/` text features + causal per-day feature builder · `drift/` personal baseline, CUSUM, hand-rolled BOCPD,
DriftState · `models/` dataset, learners, training, predictor · `explain/` SHAP grouping and plain-language
templates · `eval/` report · `safety/` crisis-text classifier · `api/` FastAPI · `personas/` demo data.

## API (all POST bodies are JSON; unknown fields are ignored)
- `GET /health` -> `{status, modelVersion, synthetic, safetyModel}`
- `POST /score` `{pseudoId, asOf, checkIns:[{at, mood?, sleep?, energy?, text?, textFeatures?, prosody?, wearable?}], epds:[{at, items[10]}]}` -> `ScoreResponse` (mirrors `packages/shared` zod).
- `POST /drift` (same body) -> `DriftState` + `pseudoId`, `modelVersion`, `days:[{date, day, values{signal}, baselineMean{signal}, bandLow{signal}, bandHigh{signal}, changePointProb{signal}, overallChangePointProb}]`. Signals: `mood, sleep, energy, language, voice, wearableSleep, wearableHrv, wearableSteps, wearableRestingHr`. The band is baseline mean +/- 1 baseline SD. `language` is a negative-language score per text and `voice` is a flatness composite (higher = flatter); both are unitless.
- `POST /safety/classify` `{text, locale?}` -> `{crisis, probability, model, threshold}`.

Behaviour notes:
- Day bucketing uses each timestamp's own calendar date in its own UTC offset. Send `+05:30` timestamps for Indian days. Day 0 is the earliest record (at most 180 days before `asOf`). Records after `asOf` are ignored. Several check-ins on the same day are averaged.
- `probability` is the mean of the last 3 daily calibrated probabilities, clipped to [0.01, 0.99]. Tiers come from `config/thresholds.json`. EPDS item 10 > 0 forces `urgent` (a safety floor). The web app's hard crisis trigger still applies.
- `urgent` is a high-confidence *risk* tier, not the crisis pathway.
- A sparse history gives a wide `ciLow`-`ciHigh` band. Drift signals are reported only after a personal baseline exists (7 observations, or 5 for text and voice).
- Raw text is turned into features in memory and is never stored or logged. Request bodies are not logged.
- `textFeatures` (`hopeless, guilt, anhedonia, withdrawal, sleep, anxiety` flags 0/1, `sentiment` -1..1, optional `embedding[8]`) can replace raw text.

## Documented deviations
- **Embeddings:** TF-IDF char 2-4 n-grams + TruncatedSVD (8 dims) instead of `paraphrase-multilingual-MiniLM-L12-v2`. This avoids a torch download of about 500 MB and keeps the pipeline deterministic.
- **librosa and ruptures are not used.** Prosody arrives as precomputed `ProsodyFeatures`.
- **Label:** "episode under way or starting within 7 days" at weekly scoring days 14-84, not just "episode by day 84". The report shows why: at 14-28 days, specificity collapses.
- **Make:** GNU make is not installed on this machine. `mingw32-make` (in `C:\MinGW\bin`) runs the same Makefile.
