/**
 * End-to-end demo flow through the real safety layer + escalation (DB required).
 * Asserts the three persona stories hold:
 *   - Ananya: no hard crisis, no model referral
 *   - Meera: model/drift flag BEFORE her weekly EPDS reaches 13, and no crisis-language false alarm
 *   - Lakshmi: hard_crisis alert on her crisis day (EPDS item 10 / crisis text)
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db";
import { loadPersonas, replayTo, resetDemo, seedCohort } from "./replay";

let dbUp = false;
beforeAll(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbUp = true;
  } catch {
    dbUp = false;
  }
  if (dbUp) await resetDemo();
}, 60_000);
afterAll(async () => {
  // Leave the database as the demo expects it (same as scripts/seed-if-empty.ts): running the unit tests against the
  // dev database used to wipe the personas, which then made /clinic/m/<Meera> 404 and /mom fall back to onboarding.
  if (dbUp) {
    await resetDemo();
    await seedCohort();
    for (const p of loadPersonas()) await replayTo(p.id, 1);
  }
  await prisma.$disconnect();
}, 120_000);

const personas = loadPersonas();
const summary = (id: string) => personas.find((p) => p.id === id)?.summary as { firstElevatedDay?: number; firstEpdsAtOrAbove13Day?: number; crisisDay?: number } | undefined;

describe.runIf(personas.length === 3)("demo personas through the real pipeline", () => {
  it("loads three personas with 56 days", () => {
    expect(personas.map((p) => p.id).sort()).toEqual(["ananya", "lakshmi", "meera"]);
    for (const p of personas) expect(p.days.length).toBe(56);
  });

  it("Meera is flagged by the model before her EPDS reaches 13, without a crisis false alarm", async () => {
    if (!dbUp) return;
    const s = summary("meera")!;
    const r = await replayTo("meera", s.firstEpdsAtOrAbove13Day! - 1);
    const alerts = await prisma.alert.findMany({ where: { motherId: r.motherId } });
    const kinds = new Set(alerts.map((a) => a.kind));
    expect(kinds.has("elevated") || kinds.has("drift")).toBe(true);
    expect(kinds.has("hard_crisis")).toBe(false);
    const epdsMax = Math.max(0, ...(await prisma.epdsResponse.findMany({ where: { motherId: r.motherId } })).map((e) => e.total));
    expect(epdsMax).toBeLessThan(13);
  }, 120_000);

  it("Lakshmi triggers the hard crisis pathway on her crisis day", async () => {
    if (!dbUp) return;
    const s = summary("lakshmi")!;
    const r = await replayTo("lakshmi", s.crisisDay!);
    const hard = await prisma.alert.findMany({ where: { motherId: r.motherId, kind: "hard_crisis" } });
    expect(hard.length).toBe(1);
    const sla = (hard[0]!.slaDueAt.getTime() - hard[0]!.createdAt.getTime()) / 60_000;
    expect(Math.round(sla)).toBe(15);
  }, 120_000);

  it("Ananya never triggers the crisis pathway or a model referral", async () => {
    if (!dbUp) return;
    const r = await replayTo("ananya", 56);
    const kinds = (await prisma.alert.findMany({ where: { motherId: r.motherId } })).map((a) => a.kind);
    expect(kinds).not.toContain("hard_crisis");
    expect(kinds).not.toContain("elevated");
  }, 120_000);

  it("scrubbing backwards replays cleanly", async () => {
    if (!dbUp) return;
    await replayTo("meera", 40);
    const r = await replayTo("meera", 10);
    expect(await prisma.checkIn.count({ where: { motherId: r.motherId, at: { gt: new Date() } } })).toBe(0);
    const n = await prisma.checkIn.count({ where: { motherId: r.motherId } });
    expect(n).toBeLessThanOrEqual(10);
  }, 120_000);
});
