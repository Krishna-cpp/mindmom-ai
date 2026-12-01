/**
 * Hard-wired safety layer — independent of the risk model.
 *
 * Three detectors run in parallel and are OR-combined:
 *   1. lexicon      — deterministic, synchronous, always runs, works offline
 *   2. classifier   — TF-IDF+LR crisis classifier in the ML service (optional)
 *   3. llm_judge    — LLM safety judge behind the provider interface (optional)
 * A detector that times out or errors simply doesn't fire; the lexicon result
 * is computed first and can never be overridden to "safe" by the others.
 */
import type { SafetyResult } from "@mindmom/shared";
import { LEXICON, type CrisisCategory } from "./lexicon";
import { variants } from "./normalize";

export interface LexiconHit {
  id: string;
  category: CrisisCategory;
  match: string;
}

export function detectLexicon(text: string): LexiconHit[] {
  if (!text || !text.trim()) return [];
  const hits: LexiconHit[] = [];
  const seen = new Set<string>();
  for (const v of variants(text)) {
    for (const p of LEXICON) {
      if (seen.has(p.id)) continue;
      const m = p.re.exec(v);
      if (m) {
        seen.add(p.id);
        hits.push({ id: p.id, category: p.category, match: m[0] });
      }
    }
  }
  return hits;
}

/** EPDS item 10: "The thought of harming myself has occurred to me" — any non-zero answer is a hard trigger. */
export function epdsItem10Trigger(items: readonly number[]): boolean {
  const item10 = items[9];
  return typeof item10 === "number" && item10 > 0;
}

export type AsyncDetector = (text: string, signal: AbortSignal) => Promise<{ crisis: boolean; detail?: unknown }>;

export interface AssessOptions {
  classifier?: AsyncDetector;
  judge?: AsyncDetector;
  timeoutMs?: number;
}

async function runWithTimeout(det: AsyncDetector | undefined, text: string, timeoutMs: number) {
  if (!det) return { crisis: false, detail: { skipped: true } };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    return await Promise.race([
      det(text, ctl.signal),
      new Promise<{ crisis: boolean; detail: unknown }>((resolve) =>
        ctl.signal.addEventListener("abort", () => resolve({ crisis: false, detail: { timeout: true } })),
      ),
    ]);
  } catch (err) {
    return { crisis: false, detail: { error: String(err) } };
  } finally {
    clearTimeout(timer);
  }
}

export async function assessText(text: string, opts: AssessOptions = {}): Promise<SafetyResult> {
  const lex = detectLexicon(text); // synchronous, before any await — cannot be lost
  const timeoutMs = opts.timeoutMs ?? 2000;
  const [cls, judge] = await Promise.all([
    runWithTimeout(opts.classifier, text, timeoutMs),
    runWithTimeout(opts.judge, text, timeoutMs),
  ]);
  const firedBy: SafetyResult["firedBy"] = [];
  if (lex.length) firedBy.push("lexicon");
  if (cls.crisis) firedBy.push("classifier");
  if (judge.crisis) firedBy.push("llm_judge");
  return {
    crisis: firedBy.length > 0,
    firedBy,
    matches: lex.map((h) => `${h.id}:${h.category}`),
    detail: { classifier: cls.detail, llm_judge: judge.detail },
  };
}

/** Synchronous, offline-capable check used on-device before anything is sent anywhere. */
export function assessTextSync(text: string): SafetyResult {
  const lex = detectLexicon(text);
  return { crisis: lex.length > 0, firedBy: lex.length ? ["lexicon"] : [], matches: lex.map((h) => `${h.id}:${h.category}`) };
}

export function assessEpds(items: readonly number[]): SafetyResult {
  const fired = epdsItem10Trigger(items);
  return { crisis: fired, firedBy: fired ? ["epds_item10"] : [], matches: fired ? [`epds.item10=${items[9]}`] : [] };
}
