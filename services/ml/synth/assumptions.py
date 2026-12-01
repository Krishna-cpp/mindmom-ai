"""Every generative assumption of the synthetic cohort, with its (approximate) literature basis.

The eval report and MODEL_CARD cite this dict. Entries marked [verified] were checked against
docs/SOURCES.md (accessed 2026-12-01); entries marked UNVERIFIED must not be used in product copy.
Per the SOURCES.md honesty rule, papers support the DIRECTION of associations only. Where no specific
quantitative source exists, the entry says "design assumption".

THE DATA IS SYNTHETIC. It is not clinically validated, not derived from real postpartum
patients, and effect sizes are chosen to be plausible, not estimated.
"""
from __future__ import annotations

DISCLAIMER = (
    "All training and evaluation data are SYNTHETIC, produced by a seeded generative simulator "
    "written for this hackathon prototype. Nothing here is clinically validated, nothing is derived "
    "from real postpartum patients, and reported metrics describe how well the model recovers the "
    "simulator's own latent structure - not real-world screening accuracy."
)

ASSUMPTIONS: dict[str, dict[str, str]] = {
    "prevalence": {
        "value": "Latent class mix: stable 56%, baby-blues-resolving 20%, gradual decline 12%, acute 5%, "
                 "anxious-predominant 7%, shifted toward non-stable classes by risk factors. Resulting "
                 "episode-by-week-12 prevalence is ~17-22%.",
        "basis": "Pooled PPD prevalence in India 22% (95% CI 19-25), 38 studies (Upadhyay et al., 2017, Bull World Health Organ 95:706-717C); 19.8% postnatal common mental disorders in LMICs (Fisher et al., 2012, Bull World Health Organ 90:139G-149G); global 17.22% (Wang et al., 2021, Transl Psychiatry 11:543). [verified: docs/SOURCES.md s1.1-1.2]",
    },
    "baby_blues": {
        "value": "Transient low mood peaking days 3-10, resolving by ~day 14-16; never labelled as an episode.",
        "basis": "Commonly cited as affecting a majority of mothers and resolving within ~2 weeks (e.g. O'Hara & Wisner, 2014) - UNVERIFIED, not in docs/SOURCES.md. Upadhyay 2017 reports lower pooled prevalence (19%) when excluding studies measuring within 2 weeks, consistent with transient early symptoms [verified].",
    },
    "onset_timing": {
        "value": "Gradual decline: onset day 15-42, slide over 21-35 days. Acute: onset day 10-60, "
                 "ramp over 3-8 days.",
        "basis": "Design assumption. (Wisner et al., 2013, JAMA Psychiatry, on postpartum onset timing - UNVERIFIED, not in docs/SOURCES.md.)",
    },
    "risk_factors": {
        "value": "Age <20, low literacy, rural residence and age 35+ raise the odds of non-stable classes "
                 "(multiplicative odds 1.1-1.5).",
        "basis": "Socioeconomic disadvantage, lack of partner support and hostile in-laws are LMIC determinants (Fisher et al., 2012) [verified]. Upadhyay 2017 found only small, non-significant differences by age, region and setting in India [verified] - so the age/rural shifts here are design assumptions that may overstate subgroup differences.",
    },
    "episode_label": {
        "value": "Clinically significant episode = trailing 7-day mean of latent depressive severity >= 0.5 "
                 "(0-1 scale). Onset = first such day. Anxiety alone does not define an episode.",
        "basis": "Design assumption; latent threshold set so expected EPDS at sustained severity ~0.6-0.7 is near the original >=13 cut-off (Cox, Holden & Sagovsky, 1987, Br J Psychiatry 150:782-786) [verified]. Levis et al., BMJ 2020;371:m4022: >=13 gives sens/spec 0.66/0.95 and >=11 maximises combined accuracy [verified] - i.e. >=13 is a deliberately late comparator.",
    },
    "epds_model": {
        "value": "Weekly EPDS (10 items, 0-3). Items 3,4,5 driven by latent anxiety (EPDS-3A); others by "
                 "depressive severity; per-mother response bias; ordinal noise. Expected total ~3-5 when "
                 "well, crosses 13 only at severity ~0.65-0.7, so the weekly questionnaire lags the latent "
                 "onset. Item 10 (self-harm) endorsed rarely, only at high severity.",
        "basis": "EPDS structure and 'past 7 days' reference period (Cox et al., 1987; LOINC 71344-6..71353-7) [verified: docs/SOURCES.md s2-3]. Anxiety subscale items 3-5 (EPDS-3A; Matthey, 2008) - UNVERIFIED. Stigma-related under-reporting: design assumption, not quantified. Item-10 endorsement rate: design assumption (~4% of simulated mothers ever endorse it).",
    },
    "micro_ratings": {
        "value": "Daily mood/sleep/energy 1-5 = person baseline + severity effect (-2.8/-2.0/-2.2 points per "
                 "unit severity) + noise; sleep/energy also depressed for everyone in weeks 1-4 (newborn care).",
        "basis": "Shorter total night sleep is the actigraphy measure most strongly linked with PPD (Sobol et al., 2024, J Sleep Res 33:e14116) [verified: docs/SOURCES.md s7]. Direction only; effect sizes are design assumptions.",
    },
    "rating_noise_by_literacy": {
        "value": "Rating noise SD 0.60 (high literacy), 0.75 (medium), 0.95 (low).",
        "basis": "Design assumption: lower literacy/numeracy makes Likert-type self-report noisier.",
    },
    "missingness_mnar": {
        "value": "Daily check-in probability = literacy base (0.88/0.78/0.62) x person engagement x "
                 "(1 - 0.40 x severity) x slow decay. EPDS completion also falls with severity. "
                 "Missing-not-at-random: declining mothers skip more.",
        "basis": "Design assumption (app-dropout literature, e.g. Torous et al., 2020 - UNVERIFIED, not in docs/SOURCES.md).",
    },
    "text": {
        "value": "Text attached to 25-65% of check-ins depending on literacy. Probability that a text "
                 "carries a negative theme = sigmoid(-2.4 + 5.5 x severity) x (1 - masking tendency). "
                 "Masking ('fine', 'all ok') is a per-mother trait (Beta(2,6), +0.10 rural). Languages: "
                 "en 25%, hi 30% (half Devanagari, half romanised), kn 25% (60% script), Hinglish 20%. "
                 "12% of Latin-script texts get typos.",
        "basis": "Depressed individuals use more first-person and negative-emotion words (Rude, Gortner & Pennebaker, 2004, Cogn Emot 18:1121-1133) [verified; English US students - limited transfer to Hindi/Kannada]. Language mix and masking rate are design assumptions.",
    },
    "prosody": {
        "value": "Per-mother baselines with between-person SD comparable to the within-person depressive "
                 "effect: pitch SD x(1-0.30 s), pitch range -3.5 st x s, pause ratio +0.14 x s, speech "
                 "rate x(1-0.18 s), energy SD x(1-0.28 s). ~60% of mothers (75% low literacy) use voice.",
        "basis": "F0, energy, speaking rate and pauses as candidate depression markers (Cummins et al., 2015, Speech Commun 71:10-49) [verified: docs/SOURCES.md s7]. Direction only; effect sizes and between-speaker spread are design assumptions.",
    },
    "wearable": {
        "value": "~40% of mothers (50% urban, 25% rural) have a wearable; worn 85% of days x (1-0.3 s). "
                 "Sleep hours -1.3 h x s, efficiency -0.08 x s, resting HR +6 bpm x s, HRV x(1-0.25 s), "
                 "steps x(1-0.35 s).",
        "basis": "Night sleep (Sobol et al., 2024) [verified]. Reduced HRV in depression (Kemp et al., 2010) - UNVERIFIED. Magnitudes are design assumptions.",
    },
    "early_signal": {
        "value": "Daily signals respond continuously to latent severity while EPDS is weekly and crosses 13 "
                 "only at higher severity, so for gradual decline daily signals drift days-to-weeks before "
                 "EPDS >= 13. This lead is a PROPERTY OF THE SIMULATOR, not an empirical finding.",
        "basis": "Design assumption motivated by the rationale for continuous monitoring; must be validated "
                 "prospectively on real data.",
    },
}
