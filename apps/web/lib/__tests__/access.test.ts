/** ASHA assignment enforcement (check-in / EPDS / help-now all go through authorizeMother). */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db";
import { authorizeMother } from "../access";
import { canAccessMother } from "../http";
import { newWrappedDataKey } from "../crypto";
import type { Session } from "../rbac";

let dbUp = false;
let motherId = "";
const ashaA: Session = { uid: "test-asha-a", role: "asha" };
const ashaB: Session = { uid: "test-asha-b", role: "asha" };

beforeAll(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbUp = true;
  } catch {
    return;
  }
  for (const u of [ashaA, ashaB]) await prisma.user.upsert({ where: { id: u.uid }, update: {}, create: { id: u.uid, role: "asha", displayName: u.uid } });
  const m = await prisma.mother.create({
    data: { pseudoId: `test_acc_${Date.now()}`, displayNameEnc: "x", ageBand: "25-29", region: "rural", literacyProxy: "low", deliveryDate: new Date(), dataKeyWrapped: newWrappedDataKey(), ashaId: ashaA.uid },
  });
  motherId = m.id;
});

afterAll(async () => {
  if (dbUp && motherId) await prisma.mother.delete({ where: { id: motherId } }).catch(() => {});
  await prisma.$disconnect();
});

describe("ASHA assignment enforcement", () => {
  it("sync canAccessMother fails closed for ASHAs (routes must use authorizeMother)", () => {
    expect(canAccessMother(ashaA, "anything")).toBe(false);
  });

  it.runIf(!!process.env.DATABASE_URL)("assigned ASHA is allowed on check-in, EPDS and help-now", async () => {
    if (!dbUp) return;
    for (const route of ["checkins", "epds", "help-now"]) {
      expect(await authorizeMother(ashaA, motherId, route, { roles: ["mother", "asha"] })).toBe(true);
    }
  });

  it.runIf(!!process.env.DATABASE_URL)("unassigned ASHA is denied and every denial is audit-logged", async () => {
    if (!dbUp) return;
    const before = await prisma.auditLog.count({ where: { action: "access.denied", actorId: ashaB.uid } });
    for (const route of ["checkins", "epds", "help-now"]) {
      expect(await authorizeMother(ashaB, motherId, route, { roles: ["mother", "asha"] })).toBe(false);
    }
    const rows = await prisma.auditLog.findMany({ where: { action: "access.denied", actorId: ashaB.uid }, orderBy: { id: "desc" }, take: 3 });
    expect((await prisma.auditLog.count({ where: { action: "access.denied", actorId: ashaB.uid } })) - before).toBe(3);
    expect(rows.map((r) => (r.meta as { route: string }).route).sort()).toEqual(["checkins", "epds", "help-now"]);
    expect(rows.every((r) => (r.meta as { reason: string }).reason === "not_assigned")).toBe(true);
  });

  it.runIf(!!process.env.DATABASE_URL)("help-now FAILS OPEN for an unassigned ASHA: urgent alert + override audit, nothing else written", async () => {
    if (!dbUp) return;
    const counts = async () =>
      Promise.all([
        prisma.checkIn.count({ where: { motherId } }),
        prisma.epdsResponse.count({ where: { motherId } }),
        prisma.riskScore.count({ where: { motherId } }),
        prisma.consentRecord.count({ where: { motherId } }),
      ]);
    const before = await counts();
    const { handleHelpNow } = await import("../services/help-now");
    const r = await handleHelpNow(ashaB, motherId);
    expect(r.status).toBe(201);
    if (r.status !== 201) return;
    expect(r.body.override).toBe(true);
    const alert = await prisma.alert.findUniqueOrThrow({ where: { id: r.body.alertId } });
    expect(alert.kind).toBe("hard_crisis");
    expect(Math.round((alert.slaDueAt.getTime() - alert.createdAt.getTime()) / 60_000)).toBe(15);
    const ov = await prisma.auditLog.findFirst({ where: { action: "unassigned_crisis_override", actorId: ashaB.uid, entityId: motherId } });
    expect(ov).not.toBeNull();
    expect((ov!.meta as { review: string }).review).toBe("required");
    expect(await counts()).toEqual(before); // no check-in, EPDS, score or consent written
    // check-ins / EPDS from the same unassigned ASHA stay forbidden
    expect(await authorizeMother(ashaB, motherId, "checkins", { roles: ["mother", "asha"] })).toBe(false);
    expect(await authorizeMother(ashaB, motherId, "epds", { roles: ["mother", "asha"] })).toBe(false);
  });

  it.runIf(!!process.env.DATABASE_URL)("help-now: assigned ASHA has no override; non-ASHA strangers are still 403; unknown mother 404", async () => {
    if (!dbUp) return;
    const { handleHelpNow } = await import("../services/help-now");
    const a = await handleHelpNow(ashaA, motherId);
    expect(a.status).toBe(201);
    if (a.status === 201) expect(a.body.override).toBe(false);
    expect((await handleHelpNow({ uid: "x", role: "mother", motherId: "someone-else" }, motherId)).status).toBe(403);
    expect((await handleHelpNow(null, motherId)).status).toBe(403);
    expect((await handleHelpNow(ashaB, "no-such-mother")).status).toBe(404);
  });

  it.runIf(!!process.env.DATABASE_URL)("mothers only reach themselves; clinicians are not allowed on these mother-side routes", async () => {
    if (!dbUp) return;
    expect(await authorizeMother({ uid: "m", role: "mother", motherId }, motherId, "epds", { roles: ["mother", "asha"] })).toBe(true);
    expect(await authorizeMother({ uid: "m2", role: "mother", motherId: "other" }, motherId, "epds", { roles: ["mother", "asha"] })).toBe(false);
    expect(await authorizeMother({ uid: "c", role: "clinician" }, motherId, "epds", { roles: ["mother", "asha"] })).toBe(false);
    expect(await authorizeMother(null, motherId, "epds")).toBe(false);
  });
});
