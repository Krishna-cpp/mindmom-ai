# Web API contracts

Paths below are relative to `/api`. JSON timestamps are ISO strings and IDs are opaque strings. **Care staff** means counselor or clinician. Sessions use the signed HTTP-only `mm_session` cookie. Unless noted, validation failures return 400 with `{error, details?}`, permission failures return 403, and missing records return 404. Optional inputs use `?`. The [route handlers](../apps/web/app/api) and [shared schemas](../packages/shared/src/index.ts) define the wire contract.

| Path | Method | Authorization | Request | Success response |
| --- | --- | --- | --- | --- |
| `/alerts` | GET | Care staff | Query `status?` (default `active`, or `all` or alert status) | `{alerts, generatedAt}`. Each alert has id, kind, status, timestamps, overdue, trigger, priority, last action, mother summary and latest score. |
| `/alerts/[id]/actions` | POST | Care staff | `{type: ActionType, note?, scheduledFor?}` | 201 `{ok, actionId, status}` |
| `/appointments` | GET | Care staff or mother self | Query `motherId?` for staff | `{appointments: [{id, motherId, firstName, at, kind, status, note}]}`. Mother's list is scoped to scheduled appointments and notes are null. |
| `/appointments` | POST | Care staff | `{motherId, at, kind?: "visit" or "call", note?}` | 201 `{id}` |
| `/appointments/[id]` | PATCH | Care staff | `{at?, status?: "scheduled" or "cancelled"}` | `{ok}` |
| `/asha/mothers` | GET | ASHA | None | `{mothers, generatedAt}` with assigned mother summaries, screening timeline metadata and PIN requirement |
| `/asha/verify-pin` | POST | ASHA assigned to mother | `{motherId, pin}` with four digits | `{ok:true}`. Wrong PIN or lockout returns `{ok:false, locked, attemptsLeft, retryAfterSec?}`. |
| `/audit` | GET | Admin or care staff | Query `motherRef?` (pseudonymous reference) | `{integrity, entries}` |
| `/auth/demo` | POST | Public demo sign-in | `{role, motherId?, name?}` | `{ok, role, motherId}` and session cookie |
| `/auth/demo` | GET | Public | None | `{session: {uid, role, motherId?, name?} or null}` |
| `/auth/demo` | DELETE | Public | None | `{ok}`, clears cookie |
| `/chat` | POST | Mother self | `{motherId, locale?: "en" or "hi" or "kn", messages: [{role, content}]}` | Crisis `{crisis:true, reply:null, alertId}` or normal `{crisis:false, reply, provider, guard}`. Rate limit returns 429. |
| `/checkins` | POST | Mother self or assigned ASHA | `CheckInInput` described below | 201 `{ok, checkInId, crisis, alertId, received:{prosody, wearable, textStored}, scored}` or 200 `{ok, checkInId, duplicate:true}` |
| `/clinic/mothers` | GET | Care staff | None | `{mothers, generatedAt}` with identity, synthetic persona, demographics, latest score, last check-in and active alert summary |
| `/demo` | GET | Public if demo mode enabled | None | `{personas: [{id, name, locale, totalDays, motherId, days}], cohortSize, metrics, fairness}` |
| `/demo` | POST | Public if demo mode enabled | `{action:"reset"}` or `{action:"replay", persona, day}` | Reset `{ok, removed, cohort, personas}` or replay `{motherId, day, events}` |
| `/epds` | POST | Mother self or assigned ASHA | `{motherId, at, items, locale}`, ten integers from 0 through 3 | 201 `{ok, epdsId, crisis, alertId, scored}` |
| `/family` | GET | Family | None | `{mothers:[{id, firstName}], requests}` scoped to active links and family requests |
| `/family/links` | GET | Mother self | None | `{links:[{id, name, relation, active, createdAt, revokedAt}]}` |
| `/family/links` | POST | Mother self | `{relation?}` | `{linkId}`, 201 for a newly created link |
| `/family/links/[id]` | DELETE | Mother who owns the link | None | `{ok}` |
| `/followups` | GET | Care staff or assigned ASHA | Query `motherId?` for staff | `{tasks}` with assignment, status, note, completion and mother summary |
| `/followups` | POST | Care staff | `{motherId, note, alertId?, dueAt?}` | 201 `{id, assignedToId}` or 409 if no ASHA is assigned |
| `/followups/[id]/complete` | POST | Assigned ASHA | `{note?}` | `{ok}` |
| `/help-now` | POST | Mother self or ASHA | `{motherId}` | 201 `{ok, alertId, created, trustedContactNotified, override}`. An ASHA assignment mismatch can pass for this hard trigger and is audited. |
| `/helplines` | GET | Public | None | Static `HelplinesConfig` with verified date and contact entries |
| `/live` | GET | Care staff | None | SSE stream with `hello`, JSON `LiveEvent` updates and comment heartbeats. Denial is plain text. |
| `/mothers` | POST | Public self-enrollment or signed-in ASHA for assisted enrollment | `{displayName, locale, ageBand, region, literacyProxy, deliveryDate, consent, trustedContact?, pin?, discreetMode?, enrolledBy?}` | 201 `{motherId, pseudoId}`. Self-enrollment sets a mother session. |
| `/mothers/[id]` | GET | Mother self or care staff | None | Base identity, delivery date and consent. Mother adds `days, lastEpdsAt`. Staff adds demographic fields, `checkIns, epds, scores, alerts, snippets`. |
| `/mothers/[id]` | DELETE | Mother self or admin | None | `{ok, erased, fhirDeleted}` |
| `/mothers/[id]/consent` | GET | Mother self or care staff | None | `{current, history}` |
| `/mothers/[id]/consent` | PUT | Mother self | `ConsentScopes` object | `{ok, consentId, current}` |
| `/mothers/[id]/drift` | GET | Care staff | None | `{available:false}` or `{available:true, ...series}` |
| `/mothers/[id]/fhir` | GET | Clinician or admin | None | `{bundle, fhirEnabled, baseUrl?}` |
| `/mothers/[id]/fhir` | POST | Clinician or admin | None | `{ok, transaction, readBack}`. Disabled export returns 409 and a remote failure returns 502. |
| `/support` | GET | Mother self, linked family, assigned ASHA or care staff | None | `{requests}` scoped to the actor and request kind |
| `/support` | POST | Mother self | `{kind: "family" or "callback" or "asha", message?}` | 201 `{id, crisis}`. Missing required link or assignment returns 409. |
| `/support/[id]/ack` | POST | Linked family for family request, care staff for callback, assigned ASHA for ASHA request | None | `{ok}` |

`CheckInInput` requires `motherId, at, mode` (text, voice or asha). It accepts optional 1–5 ratings `mood, sleep, energy`, plus `text, transcript, prosody, wearable, clientId`. `source` defaults to device. The offline outbox uses `clientId` for deduplication. The API accepts numeric prosody, and records text or features according to consent.

`ConsentScopes` contains the boolean fields `questionnaire, textJournal, voiceFeatures, transcripts, wearable, shareSnippets, research, trustedContact`. The API supports locales `en`, `hi`, and `kn`. Hindi and Kannada screening wording is unvalidated.

The demo reset deletes every mother record in the configured database, then seeds the cohort and replay personas. Use a synthetic-only database. See [Integration](INTEGRATION.md).
