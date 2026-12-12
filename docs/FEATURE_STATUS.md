# Feature status

**Real** means the described behavior is implemented. **Real (synthetic data)** covers implemented workflows that use simulated examples, a model trained on synthetic data, or demo identities. **Mock** means the interface simulates a service or outcome. The public deployment is for synthetic data only.

| Surface | Feature | Status | What runs |
| --- | --- | --- | --- |
| Landing | Cinematic story, gallery, responsive stills and motion preferences | Real | ScrollCraft, adaptive Three.js lake and particle sculpture, with still-image fallback |
| Landing | Companion preview | Mock | Scripted conversation |
| Sign-in | Demo role selection and sign-out | Real (synthetic data) | Signed session cookie and server-side authorization |
| Sign-in | Credentials, registration and password recovery | Mock | Local form feedback |
| Mother | Enrollment, check-ins, mood, screening history and consent | Real | Postgres-backed workflows, with working unvalidated Hindi and Kannada wording |
| Mother | In-browser voice features and upload disclosure | Real | Numeric prosody and consent checks |
| Companion | Orb, recorder levels, controls and local history | Real | Browser microphone and WebGL with still-image fallback |
| Companion | Chat and guarded routing | Real | API safety screening, response guard and fallback |
| Companion | Default chat provider and spoken replies | Mock | Replies come from a hosted model when configured, scripted otherwise; speech simulation remains demo-only |
| Companion | Optional Anthropic provider | Real | Requires a configured API key |
| Companion | Optional OpenAI-compatible provider | Real | Replies come from a hosted model when configured, scripted otherwise |
| Mother | Insights and appointments | Real | Personal check-in history and scheduled care |
| Mother | Journal, breathing timer, garden and display preferences | Real | On-device journal and preferences, garden derived from check-ins and local activity |
| Mother | Wellness audio | Mock | Demo player state |
| Mother | Trusted contacts, support requests and acknowledgement | Real (synthetic data) | Database-backed links and requests, with one shared demo family identity |
| Mother | Callback and ASHA request routing | Real | Care-team lookup, consented linkage where required, and in-app requests |
| Mother | Data erasure | Real | Database deletion and an audit tombstone |
| Crisis | Instant help, helplines and offline fallback | Real | Static resources and synchronous client checks |
| Crisis | Alert creation and review | Real | Hard triggers bypass scoring. Server delivery requires connectivity. |
| Clinic | Queue, roster, live alerts, SLA, review actions and detail | Real (synthetic data) | Actual persisted alerts, event stream and human review workflow |
| Clinic | Risk score, explanations, drift and cohort metrics | Real (synthetic data) | Synthetic data · not clinically validated |
| Clinic | Assign follow-up, schedule and update appointments | Real | Server-checked workflows and audit entries |
| Clinic | FHIR R4 preview and optional HAPI export | Real | Pseudonymous bundle generation and configurable transport |
| ASHA | Assigned roster, PIN check, enrollment and assisted check-in | Real | Assignment checks and offline outbox |
| ASHA | Complete an assigned follow-up | Real | Persisted task and completion note |
| Family | Linked requests and acknowledgement | Real (synthetic data) | Active-link checks and scoped access |
| Admin | Aggregate counts and audit verification | Real (synthetic data) | Database aggregates and hash-chain checks |
| Demo room | Timeline replay, reset, role links and evaluation drawer | Real (synthetic data) | Precomputed model output and real safety and alert processing |
| Judge tour | Meera and Lakshmi walkthrough | Real (synthetic data) | Real replay, role-scoped follow-up, alert and audit records. Personas and visit are synthetic. |
| Evidence | Report-derived metrics and clean holdout | Real (synthetic data) | Evaluation from committed simulator and red-team reports |

The team mock also previews an ASHA visit planner, referrals, doctor messages and admin account management. The real app has no screens for those tools.

See [Integration](INTEGRATION.md), [API contracts](API_CONTRACTS.md) and the [model card](MODEL_CARD.md).
