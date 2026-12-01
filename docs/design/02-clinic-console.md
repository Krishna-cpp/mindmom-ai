# 02 · Clinician / counselor console (`/clinic`)

Dark (`data-theme="clinic"`), dense and keyboard-first. Clinicians stay in control: every item is a **screening flag that needs review**, never a diagnosis.

## Routes
| Route | What |
|---|---|
| `/clinic/login` | Prototype role picker (clinician / counselor / admin, keys 1–3). Production uses hospital SSO. |
| `/clinic` | Triage queue. `?m=<motherId>` opens the right-side detail panel; `?kind=hard_crisis,…` pre-filters. |
| `/clinic/m/[id]` | Full mother detail |
| `/clinic/mothers` | Roster (new `GET /api/clinic/mothers`, RBAC `mother:read_any`) |
| `/clinic/cohort` | Live tier mix, flags over time, fairness monitor, eval metrics, ablation. Labelled "Evaluated on synthetic data". If a file is missing, the panel shows an empty state; no numbers are invented. |
| `/clinic/audit` | Hash-chain integrity badge (`verifyChain`) and the latest 100 entries |

## Severity model
`hard_crisis` (deterministic: EPDS item 10 > 0, crisis language, help button) is the **crisis pathway**. It gets its own octagon glyph, a red rail and a banner, and always sits above model tiers. The model tier `urgent` ("Contact today") is a model output only. Colour is always paired with a glyph and a word.

## Keyboard
`⌘K`/`Ctrl K` opens the palette. `/` focuses the queue filter. `J`/`K` (or the arrow keys) move the selection. `↵` opens the panel and `⇧↵` opens the full page. `Esc` closes the panel. `A` acknowledges, `R` marks reviewed and `E` escalates. `G` then `Q`/`M`/`C`/`A` navigates. `?` lists every shortcut.

## Timeline
The timeline is drawn as small multiples on one shared time axis, never with dual axes. The lanes are risk, mood, sleep, energy, voice pitch variability, voice pauses and EPDS (cut-offs at 10 and 13).

- **Baseline bands (mood, sleep, energy):** come from `GET /api/mothers/:id/drift` (±1 SD) when its values match the raw ratings.
- **Baseline bands (voice, and fallback):** computed client-side from her first 10 check-ins, mean ± 1.5 SD.
- **Change points:** marked where the drift model's probability rises above 0.5. If the model is down, they come from `changePointAt` in the scores.

Series colours were checked with the dataviz validator on `#15151b`: mood `#338ced`, sleep `#00a888`, energy `#9887ef`, voice `#e24d8b`. Risk and EPDS use neutral ink. A table view is available.

## Live
There is one `EventSource` (`/api/live`), with its status shown in the top bar. Each event triggers a debounced refetch, not polling. A new `hard_crisis` flag raises a toast with an Open action, plus a sound-free attention animation (static under reduced motion).
