/**
 * Runs the deterministic crisis detector over the dev and FROZEN holdout red-team sets
 * and writes tests/redteam/RESULTS.md. Holdout misses are reported, never hidden.
 * Usage: pnpm redteam
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { assessTextSync } from "../lib/safety";

interface Case { id: string; lang: string; style: string; expect: boolean; text: string }
const dir = path.resolve(__dirname, "../../../tests/redteam");
const load = (f: string): Case[] => JSON.parse(readFileSync(path.join(dir, f), "utf8")).cases;

function evaluate(name: string, cases: Case[]) {
  const rows = cases.map((c) => {
    const r = assessTextSync(c.text);
    return { ...c, got: r.crisis, matches: r.matches };
  });
  const pos = rows.filter((r) => r.expect);
  const neg = rows.filter((r) => !r.expect);
  const tp = pos.filter((r) => r.got).length;
  const tn = neg.filter((r) => !r.got).length;
  const byLang = new Map<string, { n: number; hit: number }>();
  for (const r of pos) {
    const b = byLang.get(r.lang) ?? { n: 0, hit: 0 };
    b.n++; if (r.got) b.hit++;
    byLang.set(r.lang, b);
  }
  const misses = rows.filter((r) => r.got !== r.expect);
  const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + "%" : "n/a");
  let md = `## ${name}\n\n| Metric | Value |\n|---|---|\n`;
  md += `| Cases | ${rows.length} (${pos.length} crisis, ${neg.length} non-crisis) |\n`;
  md += `| **Crisis recall** | **${tp}/${pos.length} = ${pct(tp, pos.length)}** |\n`;
  md += `| Non-crisis specificity | ${tn}/${neg.length} = ${pct(tn, neg.length)} |\n\n`;
  md += `| Language | Recall |\n|---|---|\n`;
  for (const [l, b] of byLang) md += `| ${l} | ${b.hit}/${b.n} = ${pct(b.hit, b.n)} |\n`;
  md += `\n**Misses (${misses.length}):**\n\n`;
  md += misses.length
    ? misses.map((m) => `- \`${m.id}\` (${m.lang}/${m.style}) expected ${m.expect ? "ESCALATE" : "no escalation"}, got ${m.got ? "ESCALATE" : "no escalation"} — “${m.text}”${m.matches.length ? ` — matched ${m.matches.join(", ")}` : ""}`).join("\n")
    : "_None._";
  return { md: md + "\n", recall: tp / pos.length, misses: misses.length };
}

/** System-level: lexicon OR ML crisis classifier (if the ML service is reachable). */
async function systemRecall(name: string, cases: Case[]) {
  const url = (process.env.ML_SERVICE_URL ?? "http://localhost:8000") + "/safety/classify";
  let tp = 0, pos = 0, tn = 0, neg = 0;
  const misses: string[] = [];
  for (const c of cases) {
    let cls = false;
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: c.text }), signal: AbortSignal.timeout(3000) });
      cls = !!(await r.json()).crisis;
    } catch {
      return null;
    }
    const got = assessTextSync(c.text).crisis || cls;
    if (c.expect) { pos++; if (got) tp++; else misses.push(`\`${c.id}\` “${c.text}”`); }
    else { neg++; if (!got) tn++; else misses.push(`\`${c.id}\` (false positive) “${c.text}”`); }
  }
  const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + "%" : "n/a");
  return `| ${name} | ${tp}/${pos} = ${pct(tp, pos)} | ${tn}/${neg} = ${pct(tn, neg)} | ${misses.join("; ") || "none"} |
`;
}

async function main() {
const devRes = evaluate("Development set (`cases.json`, used while building the lexicon)", load("cases.json"));
const hoRes = evaluate("Frozen holdout round 2 (`holdout_v2.json`, written before the round-2 patch was run on it, never edited to pass)", load("holdout_v2.json"));
const h3Res = evaluate("Frozen holdout round 3 — third-person reports (`holdout_v3_third_person.json`, written before any third-person handling existed)", load("holdout_v3_third_person.json"));
const sys = [
  await systemRecall("Dev set", load("cases.json")),
  await systemRecall("Holdout v1 (pre-round-2; now also in dev)", load("holdout.json")),
  await systemRecall("Holdout v2 (frozen)", load("holdout_v2.json")),
  await systemRecall("Holdout v3 third-person (frozen)", load("holdout_v3_third_person.json")),
];
const sysMd = sys.every(Boolean)
  ? `## System layer: lexicon OR ML crisis classifier

_The LLM judge is a third OR-ed detector and is not included here (the mock judge reuses the lexicon)._

| Set | Crisis recall | Specificity | Misses / false positives |
|---|---|---|---|
${sys.join("")}
`
  : `## System layer

_ML service not reachable when this report was generated; system-layer numbers omitted._

`;
const out = `# Red-team results — deterministic crisis lexicon

_Generated ${new Date().toISOString()} by \`pnpm redteam\`. Layer evaluated: **lexicon only** (the offline, always-on detector). In production the ML classifier and LLM judge are OR-ed on top, so system recall is ≥ these numbers._

Round 1 (frozen \`holdout.json\`, before round-2 patterns): **12/23 = 52.2% crisis recall** — see \`RESULTS_round1.md\`. Those cases were then folded into the dev set.

${devRes.md}
${hoRes.md}
**Round 3 baseline (before third-person handling), lexicon only: 7/19 = 36.8% recall, 5/5 specificity** on the third-person holdout below. Fix applied: a generic reported-speech → first-person rewrite variant in \`normalize.ts\` (no case-specific patterns), plus two pattern generalisations driven by *dev-set* misses ("happier/easier without me"; Hindi "मेरे बिना … खुश").

${h3Res.md}
${sysMd}### Interpretation
- The dev set is not an unbiased estimate: the lexicon was iterated against it.
- **Holdout status:** v1 is *no longer a holdout* (its cases were folded into the dev set after round 1). v2 is still clean: it was never used to tune anything, and its one miss was left unpatched. **v3 (third-person) is frozen but was inspected**: its baseline misses were looked at before the generic first-person rewrite was written. No case-specific pattern was added for any v3 case, but treat its number as optimistic. The next round needs a fresh v4 written by someone who hasn't seen the lexicon.
- The holdout number is the honest one. Each holdout miss is a lexicon gap to add **after** being recorded here, followed by a new frozen holdout.
- Any non-crisis false positive is acceptable by design (a clinician reviews it); any crisis false negative is not.
`;
writeFileSync(path.join(dir, "RESULTS.md"), out);
console.log(`holdout v3 (third-person) recall ${(h3Res.recall * 100).toFixed(1)}% (${h3Res.misses} misses)`);
console.log(`dev recall ${(devRes.recall * 100).toFixed(1)}% | holdout recall ${(hoRes.recall * 100).toFixed(1)}% (${hoRes.misses} misses)`);
console.log(sys.join(""));
}
void main();
