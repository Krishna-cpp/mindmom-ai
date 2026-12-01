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

  it.runIf(!!process.env.DATABASE_URL)("mothers only reach themselves; clinicians are not allowed on these mother-side routes", async () => {
    if (!dbUp) return;
    expect(await authorizeMother({ uid: "m", role: "mother", motherId }, motherId, "epds", { roles: ["mother", "asha"] })).toBe(true);
    expect(await authorizeMother({ uid: "m2", role: "mother", motherId: "other" }, motherId, "epds", { roles: ["mother", "asha"] })).toBe(false);
    expect(await authorizeMother({ uid: "c", role: "clinician" }, motherId, "epds", { roles: ["mother", "asha"] })).toBe(false);
    expect(await authorizeMother(null, motherId, "epds")).toBe(false);
  });
});
