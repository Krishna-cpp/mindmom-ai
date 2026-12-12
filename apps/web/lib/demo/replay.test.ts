/**
 * End-to-end demo flow through the real safety layer + escalation (DB required).
 * Asserts the three persona stories hold:
 *   - Ananya: no hard crisis, no model referral
 *   - Meera: model/drift flag BEFORE her weekly EPDS reaches 13, and no crisis-language false alarm
 *   - Lakshmi: hard_crisis alert on her crisis day (EPDS item 10 / crisis text)
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db";
import { currentConsent } from "../consent";
import { DEMO_FAMILY_UID, familyOverview } from "../care";
import { loadPersonas, replayTo, resetDemo, seedCohort, seedDemoFamilyForMeera, RESET_MEERA_HISTORY_DAY } from "./replay";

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
    let meeraId: string | undefined;
    for (const p of loadPersonas()) {
      const seeded = await replayTo(p.id, p.id === "meera" ? RESET_MEERA_HISTORY_DAY : 0);
      if (p.id === "meera") meeraId = seeded.motherId;
    }
    if (meeraId) await seedDemoFamilyForMeera(meeraId);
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

  it("seeds the reset queue with hard EPDS alerts, model flags and low-risk mothers outside the queue", async ({ skip }) => {
    if (!dbUp) return skip();
    expect(await seedCohort()).toBe(60);
    const cohort = await prisma.mother.findMany({
      where: { persona: { startsWith: "cohort:" } },
      select: {
        alerts: { select: { id: true, kind: true, status: true, trigger: true, createdAt: true, slaDueAt: true } },
        epds: { where: { item10: { gt: 0 } }, select: { item10: true } },
        scores: { orderBy: { at: "desc" }, take: 1, select: { tier: true } },
      },
    });
    expect(cohort).toHaveLength(60);
    const flags = cohort.flatMap((m) => m.alerts);
    expect(flags).toHaveLength(18);
    expect(flags.every((alert) => alert.status === "open")).toBe(true);
    expect(flags.filter((alert) => alert.kind === "elevated")).toHaveLength(6);
    expect(flags.filter((alert) => alert.kind === "watch")).toHaveLength(10);

    const unflagged = cohort.filter((mother) => mother.alerts.length === 0);
    expect(unflagged).toHaveLength(42);
    expect(unflagged.every((mother) => mother.scores[0]?.tier === "low" && mother.epds.length === 0)).toBe(true);

    const urgent = cohort.filter((mother) => mother.epds.length > 0);
    expect(urgent).toHaveLength(2);
    for (const mother of urgent) {
      expect(mother.alerts).toHaveLength(1);
      const [alert] = mother.alerts;
      expect(alert).toMatchObject({ kind: "hard_crisis", trigger: { source: "epds", firedBy: ["epds_item10"] } });
      expect(Math.round((alert!.slaDueAt.getTime() - alert!.createdAt.getTime()) / 60_000)).toBe(15);
      expect(await prisma.auditLog.count({ where: { entityId: alert!.id, action: "alert.hard_crisis.created" } })).toBe(1);
    }
  }, 120_000);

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

  it("seeds Meera's final check-in today and links family only with active trusted-contact consent", async ({ skip }) => {
    if (!dbUp) return skip();
    const seeded = await replayTo("meera", RESET_MEERA_HISTORY_DAY);
    const last = await prisma.checkIn.findFirst({ where: { motherId: seeded.motherId }, orderBy: { at: "desc" } });
    expect(last?.at.toDateString()).toBe(new Date().toDateString());

    await seedDemoFamilyForMeera(seeded.motherId);
    expect((await currentConsent(seeded.motherId)).trustedContact).toBe(true);
    const overview = await familyOverview({ uid: DEMO_FAMILY_UID, role: "family" });
    expect(overview.status).toBe(200);
    if (overview.status !== 200) return;
    expect(overview.body.mothers).toContainEqual({ id: seeded.motherId, firstName: "Meera" });
    expect(overview.body.requests).toEqual(expect.arrayContaining([
      expect.objectContaining({ firstName: "Meera", message: "Could you help me with the baby for an hour today?", status: "open" }),
    ]));
  }, 120_000);
});
