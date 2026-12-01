# MindMom AI: conventions for Claude Code sessions

This is a hackathon prototype (Code Red '26, Unisys PS-10). It screens new mothers for early signs of postpartum depression and escalates to clinicians. **It never diagnoses.**

## Layout
- `apps/web`: Next.js 15 (App Router, TS strict, Tailwind v4)
  - `lib/safety`: the deterministic crisis layer (lexicon + normaliser). It must stay ML-independent and synchronous.
  - `lib/escalation`: hard and soft triggers, SLA, dedupe.
  - `lib/llm`: the provider interface. `mock` is the default; Claude is selected via env. Output guardrails live here too.
  - `lib/crypto`: AES-256-GCM envelope encryption. `lib/audit` holds the hash-chained, append-only audit log.
  - `lib/audio`: on-device prosody features. Raw audio never leaves the browser.
  - `lib/fhir`: R4 bundle builder and HAPI client. `lib/demo`: persona replay.
  - `content/epds.ts`: EPDS item text (© RCPsych; isolated for licensing).
- `services/ml`: FastAPI with synthetic data, LightGBM, calibration, SHAP, drift detection (BOCPD + CUSUM) and the eval report.
- `packages/shared`: zod contracts, the single source of truth. Change these first; Python mirrors them in `services/ml/api/schemas.py`.
- `config/helplines.json`: helpline numbers. Never hard-code a number anywhere else.
- `tests/redteam`: dev set plus **frozen holdouts**. Never edit a holdout to make tests pass; record misses in RESULTS.md.

## Rules
- Safety first. Hard triggers (EPDS item 10 > 0, crisis language, help button) bypass the model and must work when the ML service or the LLM is down. Any change to `lib/safety` must keep `pnpm --filter web test` green.
- Never fabricate metrics, citations or dataset claims. Numbers come from `services/ml/reports/` or `docs/SOURCES.md`.
- Mother-facing UI shows no risk score, no tier, no red, and never the words "diagnosis", "depressed", "patient" or "disorder".
- Language: warm and non-stigmatising ("check-in", "support", "care team").
- No secrets in code; use `.env.example`. Ask before adding any paid service.

## Commands
```
pnpm install
pnpm --filter web localdb        # Docker-free Postgres on :54329 (or set DATABASE_URL to Supabase)
pnpm --filter web exec prisma db push && pnpm --filter web exec prisma db execute --file prisma/sql/audit_append_only.sql --schema prisma/schema.prisma
pnpm dev                         # web on :3000
make -C services/ml serve        # ML on :8000
pnpm --filter web test           # unit + integration + red-team
pnpm --filter web redteam        # writes tests/redteam/RESULTS.md
make -C services/ml eval         # writes services/ml/reports/
```
