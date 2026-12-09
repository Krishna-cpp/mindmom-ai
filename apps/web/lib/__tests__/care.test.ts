/** Step 4 care coordination: family access boundaries, support requests, ASHA follow-ups, appointments. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db";
import { authorizeMother } from "../access";
import { can, RBAC, type Session } from "../rbac";
import { newWrappedDataKey, sealForMother } from "../crypto";
import * as care from "../care";

const DB = !!process.env.DATABASE_URL;
let motherId = "";
let otherMotherId = "";
const asha: Session = { uid: "test-care-asha", role: "asha" };
const otherAsha: Session = { uid: "test-care-asha-2", role: "asha" };
const clinician: Session = { uid: "test-care-clin", role: "clinician" };
const family: Session = { uid: care.DEMO_FAMILY_UID, role: "family" };
const stranger: Session = { uid: "test-care-family-2", role: "family" };
let mom: Session;

async function makeMother(ashaId: string) {
  const key = newWrappedDataKey();
  const m = await prisma.mother.create({ data: { pseudoId: `test_care_${Date.now()}_${Math.random()}`, displayNameEnc: "x", ageBand: "25-29", region: "rural", literacyProxy: "low", deliveryDate: new Date(), dataKeyWrapped: key, ashaId } });
  await prisma.mother.update({ where: { id: m.id }, data: { displayNameEnc: sealForMother(key, m.id, "Test Mother") } });
  return m.id;
}

beforeAll(async () => {
  if (!DB) return;
  for (const u of [asha, otherAsha, clinician]) await prisma.user.upsert({ where: { id: u.uid }, update: {}, create: { id: u.uid, role: u.role, displayName: u.uid } });
  motherId = await makeMother(asha.uid);
  otherMotherId = await makeMother(otherAsha.uid);
  mom = { uid: "test-care-mom", role: "mother", motherId };
});

afterAll(async () => {
  if (DB) await prisma.mother.deleteMany({ where: { id: { in: [motherId, otherMotherId].filter(Boolean) } } }).catch(() => {});
  await prisma.$disconnect();
});

describe("family role has no clinical access", () => {
  it("holds zero RBAC permissions", () => {
    expect(RBAC.family).toEqual([]);
    for (const p of ["mother:read_any", "alert:read", "alert:act", "snippet:read", "fhir:export", "cohort:read", "audit:read"] as const) expect(can(family, p)).toBe(false);
  });

  it.runIf(DB)("is denied by authorizeMother even for a linked mother (no check-ins, EPDS, chats)", async () => {
    await care.linkFamily(mom);
    for (const route of ["checkin", "epds", "chat", "mother"]) expect(await authorizeMother(family, motherId, route)).toBe(false);
  });

  it.runIf(DB)("cannot assign follow-ups, schedule appointments or read them", async () => {
    expect((await care.createFollowUp(family, { motherId, note: "x" })).status).toBe(403);
    expect((await care.createAppointment(family, { motherId, at: new Date().toISOString() })).status).toBe(403);
    expect((await care.listAppointments(family)).status).toBe(403);
    expect((await care.listFollowUps(family)).status).toBe(403);
  });
});

describe.runIf(DB)("workflow 2: family support request → acknowledgement", () => {
  it("only an active link sees the request; revocation is immediate", async () => {
    await care.linkFamily(mom);
    const created = await care.createSupportRequest(mom, "family", "Could you take the baby for an hour?");
    expect(created.status).toBe(201);
    const id = (created.body as { id: string }).id;

    const ov = await care.familyOverview(family);
    expect(ov.status).toBe(200);
    const req = (ov.body as { requests: Array<{ id: string; message: string | null }> }).requests.find((r) => r.id === id);
    expect(req?.message).toBe("Could you take the baby for an hour?");
    // family overview carries no clinical fields
    expect(JSON.stringify(ov.body)).not.toMatch(/tier|score|epds|prob|alert/i);

    expect((await care.acknowledgeSupportRequest(stranger, id)).status).toBe(403);
    expect((await care.acknowledgeSupportRequest(family, id)).status).toBe(200);
    const mine = await care.listSupportRequests(mom);
    expect((mine.body as { requests: Array<{ id: string; status: string }> }).requests.find((r) => r.id === id)?.status).toBe("acknowledged");

    const links = (await care.listFamilyLinks(mom)).body as { links: Array<{ id: string; active: boolean }> };
    for (const l of links.links.filter((l) => l.active)) expect((await care.revokeFamily(mom, l.id)).status).toBe(200);
    const after = (await care.familyOverview(family)).body as { mothers: unknown[]; requests: Array<{ id: string }> };
    expect(after.requests.find((r) => r.id === id)).toBeUndefined();
    expect((await care.createSupportRequest(mom, "family", "hi")).status).toBe(409);
  });

  it("crisis language in a support message is screened (hard trigger still fires)", async () => {
    const r = await care.createSupportRequest(mom, "callback", "I want to end my life");
    expect(r.status).toBe(201);
    expect((r.body as { crisis: boolean }).crisis).toBe(true);
    const alert = await prisma.alert.findFirst({ where: { motherId, kind: "hard_crisis" } });
    expect(alert).not.toBeNull();
  });

  it("a mother cannot revoke someone else's link", async () => {
    const otherMom: Session = { uid: "x", role: "mother", motherId: otherMotherId };
    const l = (await care.linkFamily(mom)).body as { linkId: string };
    expect((await care.revokeFamily(otherMom, l.linkId)).status).toBe(404);
  });
});

describe.runIf(DB)("support request routing", () => {
  it("lists requests only for their intended audience and assigned ASHA", async () => {
    await care.linkFamily(mom);
    const toFamily = await prisma.supportRequest.create({ data: { motherId, kind: "family" } });
    const callback = await prisma.supportRequest.create({ data: { motherId, kind: "callback" } });
    const toAsha = await prisma.supportRequest.create({ data: { motherId, kind: "asha" } });
    const toOtherAsha = await prisma.supportRequest.create({ data: { motherId: otherMotherId, kind: "asha" } });
    const fixtureIds = new Set([toFamily.id, callback.id, toAsha.id, toOtherAsha.id]);

    for (const [actor, expected] of [
      [mom, [toFamily.id, callback.id, toAsha.id]],
      [family, [toFamily.id]],
      [stranger, []],
      [asha, [toAsha.id]],
      [otherAsha, [toOtherAsha.id]],
      [clinician, [callback.id]],
    ] as const) {
      const result = await care.listSupportRequests(actor);
      expect(result.status).toBe(200);
      if (result.status !== 200) throw new Error("Support requests could not be listed");
      const visible = result.body.requests.map((request) => request.id).filter((id) => fixtureIds.has(id));
      expect(visible.sort()).toEqual([...expected].sort());
    }
  });

  it("rejects acknowledgements from the wrong audience without changing the request", async () => {
    const callback = await prisma.supportRequest.create({ data: { motherId, kind: "callback" } });
    const toAsha = await prisma.supportRequest.create({ data: { motherId, kind: "asha" } });
    for (const [actor, id] of [
      [null, callback.id],
      [mom, callback.id],
      [family, callback.id],
      [asha, callback.id],
      [clinician, toAsha.id],
      [otherAsha, toAsha.id],
    ] as const) {
      expect((await care.acknowledgeSupportRequest(actor, id)).status).toBe(403);
    }
    expect(await prisma.supportRequest.count({ where: { id: { in: [callback.id, toAsha.id] }, status: "acknowledged" } })).toBe(0);

    expect((await care.acknowledgeSupportRequest(clinician, callback.id)).status).toBe(200);
    expect((await care.acknowledgeSupportRequest(asha, toAsha.id)).status).toBe(200);
    expect(await prisma.supportRequest.findUnique({ where: { id: callback.id } })).toMatchObject({ acknowledgedBy: clinician.uid });
    expect(await prisma.supportRequest.findUnique({ where: { id: toAsha.id } })).toMatchObject({ acknowledgedBy: asha.uid });
  });
});

describe.runIf(DB)("workflow 1 backend: clinician → ASHA follow-up → completed", () => {
  it("assigns to the mother's ASHA; only that ASHA can complete it; audited", async () => {
    const c = await care.createFollowUp(clinician, { motherId, note: "Home visit this week, please." });
    expect(c.status).toBe(201);
    const { id, assignedToId } = c.body as { id: string; assignedToId: string };
    expect(assignedToId).toBe(asha.uid);

    const theirs = (await care.listFollowUps(otherAsha)).body as { tasks: Array<{ id: string }> };
    expect(theirs.tasks.find((t) => t.id === id)).toBeUndefined();
    expect((await care.completeFollowUp(otherAsha, id, "")).status).toBe(403);
    expect((await care.completeFollowUp(clinician, id, "")).status).toBe(403);
    expect((await care.completeFollowUp(asha, id, "Visited, she is resting.")).status).toBe(200);

    const seen = (await care.listFollowUps(clinician, motherId)).body as { tasks: Array<{ id: string; status: string; completionNote: string | null }> };
    const t = seen.tasks.find((x) => x.id === id);
    expect(t?.status).toBe("done");
    expect(t?.completionNote).toBe("Visited, she is resting.");
    expect(await prisma.auditLog.count({ where: { entityId: id } })).toBeGreaterThanOrEqual(2);
  });

  it("ASHAs and mothers cannot assign follow-ups", async () => {
    expect((await care.createFollowUp(asha, { motherId, note: "x" })).status).toBe(403);
    expect((await care.createFollowUp(mom, { motherId, note: "x" })).status).toBe(403);
  });
});

describe.runIf(DB)("appointments", () => {
  it("clinician schedules; the mother sees her own (without clinical notes); reschedule and cancel", async () => {
    const at = new Date(Date.now() + 3 * 86_400_000).toISOString();
    const c = await care.createAppointment(clinician, { motherId, at, kind: "call", note: "clinical note" });
    expect(c.status).toBe(201);
    const id = (c.body as { id: string }).id;
    const mine = (await care.listAppointments(mom)).body as { appointments: Array<{ id: string; note: string | null }> };
    expect(mine.appointments.find((a) => a.id === id)?.note).toBeNull();
    expect((await care.updateAppointment(mom, id, { status: "cancelled" })).status).toBe(403);
    expect((await care.updateAppointment(clinician, id, { at: new Date(Date.now() + 5 * 86_400_000).toISOString() })).status).toBe(200);
    expect((await care.updateAppointment(clinician, id, { status: "cancelled" })).status).toBe(200);
    const after = (await care.listAppointments(mom)).body as { appointments: Array<{ id: string }> };
    expect(after.appointments.find((a) => a.id === id)).toBeUndefined();
  });

  it("ignores a motherId filter from a mother session and returns only her visits", async () => {
    const at = new Date(Date.now() + 86_400_000);
    const own = await prisma.appointment.create({ data: { motherId, clinicianId: clinician.uid, at } });
    const other = await prisma.appointment.create({ data: { motherId: otherMotherId, clinicianId: clinician.uid, at, note: "Care team only" } });
    const result = await care.listAppointments(mom, otherMotherId);
    expect(result).toMatchObject({ status: 200, body: { appointments: [{ id: own.id, motherId, note: null }] } });

    const staff = await care.listAppointments(clinician, otherMotherId);
    expect(staff).toMatchObject({ status: 200, body: { appointments: [{ id: other.id, motherId: otherMotherId, note: "Care team only" }] } });
  });
});
