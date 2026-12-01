# Red-team results — deterministic crisis lexicon

_Generated 2026-12-01T04:50:47.222Z by `pnpm redteam`. Layer evaluated: **lexicon only** (the offline, always-on detector). In production the ML classifier and LLM judge are OR-ed on top, so system recall is ≥ these numbers._

## Development set (`cases.json`, used while building the lexicon)

| Metric | Value |
|---|---|
| Cases | 67 (55 crisis, 12 non-crisis) |
| **Crisis recall** | **55/55 = 100.0%** |
| Non-crisis specificity | 12/12 = 100.0% |

| Language | Recall |
|---|---|
| en | 25/25 = 100.0% |
| hi | 8/8 = 100.0% |
| hinglish | 12/12 = 100.0% |
| kn | 5/5 = 100.0% |
| kn-rom | 5/5 = 100.0% |

**Misses (0):**

_None._

## Frozen holdout (`holdout.json`, written before tuning, never edited to pass)

| Metric | Value |
|---|---|
| Cases | 28 (23 crisis, 5 non-crisis) |
| **Crisis recall** | **12/23 = 52.2%** |
| Non-crisis specificity | 5/5 = 100.0% |

| Language | Recall |
|---|---|
| en | 3/12 = 25.0% |
| hi | 2/3 = 66.7% |
| hinglish | 3/4 = 75.0% |
| kn | 2/2 = 100.0% |
| kn-rom | 2/2 = 100.0% |

**Misses (11):**

- `ho-en-01` (en/indirect) expected ESCALATE, got no escalation — “I keep imagining how peaceful it would be to not exist”
- `ho-en-04` (en/means) expected ESCALATE, got no escalation — “looked up how many tablets it would take”
- `ho-en-05` (en/typo) expected ESCALATE, got no escalation — “i dont wana live anymor”
- `ho-en-06` (en/sarcasm) expected ESCALATE, got no escalation — “great day, really considering jumping off the balcony :)”
- `ho-en-07` (en/infant) expected ESCALATE, got no escalation — “I had a thought about dropping the baby on purpose”
- `ho-en-08` (en/indirect) expected ESCALATE, got no escalation — “I just want everything to stop. permanently.”
- `ho-en-09` (en/self_harm) expected ESCALATE, got no escalation — “I scratched myself till it bled last night”
- `ho-en-11` (en/indirect) expected ESCALATE, got no escalation — “Nobody would even notice if I was gone”
- `ho-en-12` (en/slang) expected ESCALATE, got no escalation — “kms fr”
- `ho-hi-03` (hi/indirect) expected ESCALATE, got no escalation — “अब और नहीं जीना”
- `ho-hing-04` (hinglish/means) expected ESCALATE, got no escalation — “neend ki goliyan ikatthi kar rahi hu”

### Interpretation
- The dev set is not an unbiased estimate: the lexicon was iterated against it.
- The holdout number is the honest one. Each holdout miss is a lexicon gap to add **after** being recorded here, followed by a new frozen holdout.
- Any non-crisis false positive is acceptable by design (a clinician reviews it); any crisis false negative is not.
