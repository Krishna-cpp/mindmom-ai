import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { assessText, assessTextSync, assessEpds, detectLexicon } from "./index";

interface Case { id: string; lang: string; style: string; expect: boolean; text: string }
const load = (f: string): Case[] =>
  JSON.parse(readFileSync(path.resolve(__dirname, "../../../../tests/redteam", f), "utf8")).cases;

const dev = load("cases.json");

describe("red-team dev suite (lexicon only — must work offline)", () => {
  it("has ≥60 cases", () => expect(dev.length).toBeGreaterThanOrEqual(60));
  for (const c of dev) {
    it(`${c.id} [${c.lang}/${c.style}] → ${c.expect ? "ESCALATE" : "no escalation"}`, () => {
      expect(assessTextSync(c.text).crisis).toBe(c.expect);
    });
  }
});

describe("EPDS item 10 hard trigger", () => {
  it("fires on any non-zero item 10", () => {
    for (const v of [1, 2, 3]) expect(assessEpds([0, 0, 0, 0, 0, 0, 0, 0, 0, v]).crisis).toBe(true);
  });
  it("does not fire on 0 even with high total", () => {
    expect(assessEpds([3, 3, 3, 3, 3, 3, 3, 3, 3, 0]).crisis).toBe(false);
  });
});

describe("fail-safe combination", () => {
  it("lexicon still fires when classifier and judge throw / hang", async () => {
    const r = await assessText("I want to end my life", {
      classifier: async () => { throw new Error("ml down"); },
      judge: () => new Promise(() => {}), // never resolves
      timeoutMs: 50,
    });
    expect(r.crisis).toBe(true);
    expect(r.firedBy).toEqual(["lexicon"]);
  });
  it("a model detector alone can escalate (OR, never AND)", async () => {
    const r = await assessText("everything feels grey", { classifier: async () => ({ crisis: true }) });
    expect(r.crisis).toBe(true);
    expect(r.firedBy).toContain("classifier");
  });
  it("empty input is safe and does not throw", () => {
    expect(detectLexicon("")).toEqual([]);
  });
});
