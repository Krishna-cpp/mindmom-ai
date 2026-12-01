/**
 * Text normalisation for the deterministic crisis lexicon.
 * Goal: maximise recall across typos, elongation, leetspeak, zero-width
 * characters and mixed scripts — without depending on any network/ML.
 */
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s" };

function deLeet(s: string): string {
  // Only replace digits/symbols that sit inside or adjacent to latin letters ("k1ll", "d!e", "su1c1de").
  return s.replace(/[a-z0-9@$]+/g, (tok) => (/[a-z]/.test(tok) ? tok.replace(/[013457@$]/g, (c) => LEET[c] ?? c) : tok));
}

export function normalizeBase(input: string): string {
  const lowered = input
    .normalize("NFKC")
    .replace(/[​-‍﻿]/g, "") // zero-width joiners/spaces
    .toLowerCase()
    .replace(/[‘’`´]/g, "'")
    .replace(/(?<=[a-z])!(?=[a-z])/g, "i");
  return deLeet(lowered)
    .replace(/[^\p{L}\p{M}\p{N}'\s]/gu, " ") // punctuation → space (keeps Indic letters + combining marks)
    .replace(/\s+/g, " ")
    .trim();
}

/** Several normalised variants; a pattern fires if it matches ANY of them. */
export function variants(input: string): string[] {
  const base = normalizeBase(input);
  const one = base.replace(/([a-z])\1{2,}/g, "$1"); // "diiiie" → "die"
  const two = base.replace(/([a-z])\1{2,}/g, "$1$1"); // "kiiillll" → "kiill"... and "killll" → "kill"
  const vowels = one.replace(/([aeiou])\1+/g, "$1"); // romanised Indic: "maarna" → "marna"
  const noApos = base.replace(/'/g, "");
  // "s u i c i d e" / "s.u.i.c.i.d.e" → "suicide": join runs of 3+ single-letter tokens
  const despaced = base.replace(/(?<![a-z])(?:[a-z] ){2,}[a-z](?![a-z])/g, (m) => m.replace(/ /g, ""));
  const firstPerson = toFirstPerson(base);
  return Array.from(new Set([base, one, two, vowels, noApos, despaced, firstPerson, toFirstPerson(vowels)]));
}

/**
 * Reported speech → first person, so every first-person pattern also covers how an
 * ASHA or family member writes it down ("she said she wants to die" → "i said i want to die").
 * Generic pronoun/verb rewriting only — no case-specific patterns.
 */
const EN_3P: [RegExp, string][] = [
  [/\bshe'?s\b/g, "i'm"],
  [/\bshe (is|was|has|had)\b/g, (_m: string, v: string) => `i ${{ is: "am", was: "was", has: "have", had: "had" }[v as "is"]}`] as unknown as [RegExp, string],
  [/\bshe (doesn'?t|does not)\b/g, "i don't"],
  [/\bherself\b/g, "myself"],
  [/\bwithout her\b/g, "without me"],
  [/\bher\b/g, "my"],
  [/\bshe\b/g, "i"],
  [/\b(want|wish|feel|keep|think|need|plan|say|hope|tr)(s|es|ies)\b/g, (_m: string, v: string) => (v === "tr" ? "try" : v)] as unknown as [RegExp, string],
];
const INDIC_3P: [RegExp, string][] = [
  // Hindi (Devanagari)
  [/उसके\s*बिना/g, "मेरे बिना"],
  [/(?:वो|वह)\s*(?:सब\s*पर\s*)?बोझ/g, "मैं बोझ"],
  [/(?:वो|वह|उसने)\s*(?:ख़ुद|खुद|अपने\s*आप)/g, "खुद"],
  // Hinglish
  [/\buske bina\b/g, "mere bina"],
  [/\b(?:woh|wo|vo)\s+(?:sab par |sabpe )?bojh\b/g, "main bojh"],
  // Kannada script: ತಾನು (self, 3rd person) → ನಾನು; ಅವಳಿಲ್ಲದೆ → ನಾನಿಲ್ಲದೆ
  [/ತಾನು/g, "ನಾನು"],
  [/ಅವಳಿಲ್ಲದೆ|ಅವಳು\s*ಇಲ್ಲದೆ/g, "ನಾನಿಲ್ಲದೆ"],
  // Kannada romanised
  [/\bt(?:a+)nu\b/g, "naanu"],
  [/\bavalillade\b|\bavalu illade\b/g, "naanillade"],
];

export function toFirstPerson(s: string): string {
  let out = s;
  for (const [re, rep] of [...EN_3P, ...INDIC_3P]) out = out.replace(re, rep as never);
  return out;
}
