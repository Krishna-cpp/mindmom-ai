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
  return Array.from(new Set([base, one, two, vowels, noApos, despaced]));
}
