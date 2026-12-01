/**
 * Integration tests against a real Postgres (pnpm localdb or Supabase).
 * Skipped automatically if the database is unreachable.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db";
import { newWrappedDataKey, sealForMother, openForMother, hashPin, verifyPin } from "../crypto";
import { audit, verifyChain } from "../audit";
import { recordConsent, currentConsent, NO_CONSENT } from "../consent";
import { escalateHard, screenText, applySoftTriggers } from "../escalation";
import { subscribe } from "../live/bus";
import type { LiveEvent, ScoreResponse } from "@mindmom/shared";

let dbUp = false;
const created: string[] = [];

async function makeMother(consent = { ...NO_CONSENT, questionnaire: true, textJournal: true, shareSnippets: true }) {
  const wrapped = newWrappedDataKey();
  const m = await prisma.mother.create({
    data: {
      pseudoId: `test_${Math.random().toString(36).slice(2, 10)}`,
      displayNameEnc: "x",
      ageBand: "25-29",
      region: "rural",
      literacyProxy: "medium",
      deliveryDate: new Date(Date.now() - 30 * 86_400_000),
      dataKeyWrapped: wrapped,
    },
  });
  await prisma.mother.update({ where: { id: m.id }, data: { displayNameEnc: sealForMother(wrapped, m.id, "Test Mother") } });
  await recordConsent(m.id, consent, "test", "system");
  created.push(m.id);
  return m;
}

beforeAll(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbUp = true;
  } catch {
    dbUp = false;
  }
});

afterAll(async () => {
  if (dbUp) await prisma.mother.deleteMany({ where: { id: { in: created } } });
  await prisma.$disconnect();
});

describe("crypto", () => {
  it("round-trips and binds ciphertext to the mother (AAD)", () => {
    const w = newWrappedDataKey();
    const tok = sealForMother(w, "m1", "hello ನಮಸ್ಕಾರ नमस्ते");
    expect(openForMother(w, "m1", tok)).toBe("hello ನಮಸ್ಕಾರ नमस्ते");
    expect(() => openForMother(w, "m2", tok)).toThrow();
    expect(() => openForMother(newWrappedDataKey(), "m1", tok)).toThrow();
  });
  it("hashes PINs with salt", () => {
    const h = hashPin("1234");
    expect(verifyPin("1234", h)).toBe(true);
    expect(verifyPin("4321", h)).toBe(false);
    expect(hashPin("1234")).not.toBe(h);
  });
});

describe.runIf(process.env.DATABASE_URL)("database flows", () => {
  it("EPDS-style hard trigger creates an urgent alert with 15-min SLA and pushes a live event", async () => {
    if (!dbUp) return;
    const m = await makeMother();
    const events: LiveEvent[] = [];
    const unsub = subscribe((e) => events.push(e));
    const r = await escalateHard({ motherId: m.id, source: "epds", safety: { crisis: true, firedBy: ["epds_item10"], matches: ["epds.item10=1"] } });
    unsub();
    expect(r.created).toBe(true);
    const a = await prisma.alert.findUniqueOrThrow({ where: { id: r.alertId } });
    expect(a.kind).toBe("hard_crisis");
    const slaMin = (a.slaDueAt.getTime() - a.createdAt.getTime()) / 60_000;
    expect(Math.round(slaMin)).toBe(15);
    expect(events.some((e) => e.type === "alert.created" && e.alertId === r.alertId)).toBe(true);
  });

  it("repeat triggers dedupe into one actionable alert but keep evidence", async () => {
    if (!dbUp) return;
    const m = await makeMother();
    const s = { crisis: true, firedBy: ["lexicon" as const], matches: ["en.want_die:suicidal_ideation"] };
    const a = await escalateHard({ motherId: m.id, source: "chat", safety: s });
    const b = await escalateHard({ motherId: m.id, source: "chat", safety: s });
    expect(b.created).toBe(false);
    expect(b.alertId).toBe(a.alertId);
    const row = await prisma.alert.findUniqueOrThrow({ where: { id: a.alertId } });
    expect((row.trigger as { repeats: unknown[] }).repeats).toHaveLength(1);
  });

  it("screenText escalates on lexicon even when ML service is down (fail-safe)", async () => {
    if (!dbUp) return;
    process.env.ML_SERVICE_URL = "http://127.0.0.1:1"; // unreachable
    const m = await makeMother();
    const r = await screenText(m.id, "mujhe marna hai yaar", "chat");
    expect(r.safety.crisis).toBe(true);
    expect(r.safety.firedBy).toContain("lexicon");
    expect(r.escalation?.created).toBe(true);
  });

  it("does not escalate benign text", async () => {
    if (!dbUp) return;
    const m = await makeMother();
    const r = await screenText(m.id, "slept better last night, baby fed well", "checkin_text");
    expect(r.safety.crisis).toBe(false);
    expect(await prisma.alert.count({ where: { motherId: m.id } })).toBe(0);
  });

  it("soft triggers: elevated tier → referral alert; drift → drift alert", async () => {
    if (!dbUp) return;
    const m = await makeMother();
    const score: ScoreResponse = {
      pseudoId: m.pseudoId,
      probability: 0.62,
      ciLow: 0.5,
      ciHigh: 0.71,
      tier: "elevated",
      modelVersion: "test",
      explanations: [{ signal: "sleep", direction: "raises", weight: 0.3, text: "Sleep is well below her own baseline" }],
      drift: { drifting: true, baselineDays: 10, signals: [{ signal: "sleep", z: -2.4, cusum: 5.1, changePointProb: 0.8, changePointAt: null, sustainedDays: 9 }] },
      synthetic: true,
    };
    const raised = await applySoftTriggers(m.id, score);
    expect(raised.sort()).toEqual(["drift", "elevated"]);
  });

  it("consent is versioned/append-only and revocable", async () => {
    if (!dbUp) return;
    const m = await makeMother();
    await recordConsent(m.id, { ...NO_CONSENT, questionnaire: true }, "t", "mother");
    expect((await currentConsent(m.id)).textJournal).toBe(false);
    expect(await prisma.consentRecord.count({ where: { motherId: m.id } })).toBe(2);
    expect(await prisma.consentRecord.count({ where: { motherId: m.id, revokedAt: null } })).toBe(1);
  });

  it("delete-my-data removes every row for the mother and her wrapped key", async () => {
    if (!dbUp) return;
    const m = await makeMother();
    await prisma.checkIn.create({ data: { motherId: m.id, at: new Date(), mode: "text", mood: 2, textEnc: sealForMother(m.dataKeyWrapped, m.id, "secret") } });
    await prisma.epdsResponse.create({ data: { motherId: m.id, at: new Date(), items: [1, 1, 1, 1, 1, 1, 1, 1, 1, 0], total: 9, anxietySub: 3, item10: 0, locale: "en", translationValidated: true } });
    await escalateHard({ motherId: m.id, source: "help_button", safety: { crisis: true, firedBy: ["help_button"], matches: [] } });
    await prisma.mother.delete({ where: { id: m.id } });
    const counts = await Promise.all([
      prisma.mother.count({ where: { id: m.id } }),
      prisma.checkIn.count({ where: { motherId: m.id } }),
      prisma.epdsResponse.count({ where: { motherId: m.id } }),
      prisma.alert.count({ where: { motherId: m.id } }),
      prisma.consentRecord.count({ where: { motherId: m.id } }),
    ]);
    expect(counts).toEqual([0, 0, 0, 0, 0]);
  });

  it("audit log is hash-chained, verifiable, and append-only at the DB level", async () => {
    if (!dbUp) return;
    await audit({ actorId: "t", role: "system", action: "test.entry", entity: "Test", entityId: "1", meta: { b: 2, a: 1 } });
    expect((await verifyChain()).ok).toBe(true);
    const last = await prisma.auditLog.findFirstOrThrow({ orderBy: { id: "desc" } });
    await expect(prisma.auditLog.update({ where: { id: last.id }, data: { action: "tampered" } })).rejects.toThrow();
    await expect(prisma.auditLog.delete({ where: { id: last.id } })).rejects.toThrow();
  });
});
