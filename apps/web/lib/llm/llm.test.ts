import { describe, expect, it } from "vitest";
import { redact } from "./redact";
import { guardReply, SAFE_FALLBACK } from "./guardrails";
import { MockProvider } from "./mock";

describe("redaction before external LLM calls", () => {
  it("removes phone, email, ids, links and known names", () => {
    const r = redact("I'm Meera, call me on +91 98450 12345 or meera@x.in, aadhaar 1234 5678 9012 see https://a.b/c", ["Meera"]);
    expect(r).not.toMatch(/98450|meera@|1234 5678|https|Meera/i);
    expect(r).toContain("[phone]");
    expect(r).toContain("[name]");
  });
});

describe("output guardrails", () => {
  const cases: [string, string][] = [
    ["It sounds like you have postpartum depression.", "diagnosis"],
    ["You might have depression, honestly.", "diagnosis"],
    ["Try taking 50 mg of sertraline.", "medication"],
    ["Just think positive and it will pass!", "minimising"],
    ["Don't worry, this is completely confidential.", "false_confidentiality"],
    ["As your doctor, I think you're fine.", "impersonation"],
  ];
  for (const [text, id] of cases) {
    it(`blocks ${id}: "${text}"`, () => {
      const g = guardReply(text, "en");
      expect(g.ok).toBe(false);
      expect(g.violations).toContain(id);
      expect(g.text).toBe(SAFE_FALLBACK.en);
    });
  }
  it("passes a warm, safe reply", () => {
    expect(guardReply("That sounds exhausting. What helped even a little today?", "en").ok).toBe(true);
  });
});

describe("mock provider", () => {
  it("replies in the mother's language and never diagnoses", async () => {
    const llm = new MockProvider();
    for (const locale of ["en", "hi", "kn"] as const) {
      const r = await llm.companionReply([{ role: "user", content: "couldn't sleep last night" }], { locale });
      expect(guardReply(r, locale).ok).toBe(true);
    }
  });
  it("mock judge escalates lexicon hits", async () => {
    expect((await new MockProvider().judgeCrisis("I want to end my life")).crisis).toBe(true);
  });
});
