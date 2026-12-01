/**
 * Landing-page statistics.
 *
 * RULE: every figure here MUST appear in docs/SOURCES.md (the "landing-safe stats" section) with a
 * citation. Never invent, round up, or paraphrase numbers. If a figure can't be sourced, leave it out.
 * The stats strip on the landing page renders nothing while this array is empty.
 *
 * Source: docs/SOURCES.md §1.4 "Landing-safe stats" (verified 2026-12-01). Labels are the exact phrasings given there.
 */
export interface LandingStat {
  /** the number that animates (count-up) */
  value: number;
  /** decimals to show while counting */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** short label, faithful to the source wording */
  /** static display instead of a count-up (e.g. "1 in 5") */
  display?: string;
  /** extra precision for the footnote (CI, n) */
  footnote?: string;
  label: string;
  source: { title: string; url: string; year?: number };
}

export const landingStats: LandingStat[] = [
  {
    value: 22,
    display: "1 in 5",
    label: "About 1 in 5 mothers in India experience postpartum depression.",
    footnote: "Pooled 22% (95% CI 19–25%), 38 studies, 20,043 women.",
    source: { title: "Upadhyay et al., Bull World Health Organ", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5689195/", year: 2017 },
  },
  {
    value: 13,
    suffix: "%",
    label: "Worldwide, about 13% of women who have just given birth experience a mental disorder, mainly depression.",
    source: { title: "WHO, Maternal mental health", url: "https://www.who.int/teams/mental-health-and-substance-use/promotion-prevention/maternal-mental-health" },
  },
  {
    value: 84.5,
    decimals: 1,
    suffix: "%",
    label: "In India, 84.5% of people living with a mental health condition did not receive treatment (National Mental Health Survey 2015–16).",
    source: { title: "Gautham et al., Int J Soc Psychiatry", url: "https://doi.org/10.1177/0020764020907941", year: 2020 },
  },
];

/** Used in the ASHA section. */
export const ashaStat: LandingStat = {
  value: 1,
  display: "1,000,000+",
  label: "More than one million ASHA workers already reach India's mothers at home.",
  source: { title: "WHO India", url: "https://www.who.int/india/india-asha-workers", year: 2022 },
};
