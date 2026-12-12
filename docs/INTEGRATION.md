# Integration

## Local stack

From the repository root, install workspace dependencies with `pnpm install`, then run `pnpm start:all`. The bootstrap creates the local environment, starts Postgres on port 54329, applies the Prisma schema and append-only audit trigger, seeds the demo, and starts web on port 3000. It also starts FastAPI on port 8000 when a supported Python is available. See the [README](../README.md) for prerequisites.

For a manual setup, use [.env.example](../.env.example) as the source for `apps/web/.env`. Set `DATABASE_URL`, `DIRECT_URL`, a base64-encoded 32-byte `MASTER_KEY_B64`, and a strong `SESSION_SECRET`. Keep the master key stable for existing encrypted records.

```sh
pnpm --filter web localdb
# In a separate terminal
pnpm --filter web db:push
pnpm --filter web exec prisma db execute --file prisma/sql/audit_append_only.sql --schema prisma/schema.prisma
pnpm --filter web demo:reset
pnpm dev
```

## Boundaries between services

- **Web and Postgres.** Prisma stores submissions, safety alerts, care tasks, appointments, consent history and the audit chain. Sensitive text and identity fields use envelope encryption. The client extracts voice prosody locally and sends numeric features when enabled.
- **Web and FastAPI.** Set `ML_SERVICE_URL`. FastAPI loads the committed model artifacts and exposes `GET /health`. Live scoring is best-effort. Demo replay uses committed synthetic scores. Deterministic safety rules and the help entry points operate independently of scoring.
- **Web and companion provider.** `LLM_PROVIDER=mock` is the default. For hosted OpenAI-compatible chat completions, set `LLM_PROVIDER=openai-compatible`, `LLM_BASE_URL` (defaults to `https://api.groq.com/openai/v1`), `LLM_API_KEY`, and `LLM_MODEL` (defaults to `openai/gpt-oss-120b`). The adapter sends the system prompt and the last 12 redacted conversation turns only; it does not send account, identity, or profile fields. It times out after 8 seconds and silently uses the scripted mock reply on network errors, non-success responses (including 429), or malformed output. Input safety screening still runs before generation, and reply guards and fallback text apply after it. Alternatively set `LLM_PROVIDER=anthropic` and `ANTHROPIC_API_KEY` for the Anthropic provider. Without provider configuration, replies are scripted.
- **Live clinic updates.** `GET /api/live` uses same-origin Server-Sent Events and an in-process event bus. The deployment runs a long-lived Node process. A multi-instance deployment would require shared event delivery.
- **FHIR R4.** Staff can preview a pseudonymous transaction bundle. `FHIR_ENABLED=true` enables sending it to `FHIR_BASE_URL`, with read-back. Use synthetic data on the public HAPI test server. See [Architecture](ARCHITECTURE.md) for the proposed HL7 v2 and ABDM path.

## Identity and deployment

`/signin` issues signed demo sessions through `/api/auth/demo`. Server-side checks enforce mother self-access, ASHA assignment, staff capabilities and family links. Demo identities are selectable and the example family account is shared. Credentials and password recovery are simulated. Production integration requires a verified identity provider, server-assigned roles, secure session lifecycle, and individual family accounts.

The Render blueprint uses Neon for Postgres, a Node web service and a separate FastAPI service. Configure the pooled and direct database URLs, stable secrets, and the ML service URL. `start:render` applies the schema and audit trigger before startup. Restrict this blueprint to synthetic data. `/api/demo` is enabled unless `DEMO_MODE=false`, and its reset deletes every mother record. Disabling only that route leaves demo sign-in available.

For callers, see [API contracts](API_CONTRACTS.md). For deployment readiness and validation, see [Privacy and ethics](PRIVACY_ETHICS.md) and the [pilot plan](PILOT_PLAN.md).
