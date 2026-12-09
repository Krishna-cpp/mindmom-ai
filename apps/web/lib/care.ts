/**
 * Care-team coordination (step 4): family access, support requests, ASHA follow-ups, appointments.
 * Pure functions of (session, input) → { status, body } so every permission rule is unit-testable without cookies.
 * Every write is audit-logged. Urgent help is NOT here: it stays on /api/help-now (deterministic hard trigger).
 * A family user NEVER receives check-ins, chats, journal, EPDS, scores, tiers or clinical notes.
 */
import { prisma } from "./db";
import { audit } from "./audit";
import { can, type Session } from "./rbac";
import { openForMother, sealForMother } from "./crypto";
import { screenText } from "./escalation";

export type Result<T> = { status: 200 | 201; body: T } | { status: 400 | 403 | 404 | 409; body: { error: string } };
const deny = (error = "forbidden") => ({ status: 403 as const, body: { error } });
const notFound = () => ({ status: 404 as const, body: { error: "not_found" } });
const isStaff = (s: Session | null) => can(s, "alert:act");

async function mother(id: string) {
  return prisma.mother.findUnique({ where: { id }, select: { id: true, pseudoId: true, ashaId: true, dataKeyWrapped: true, displayNameEnc: true } });
}
function nameOf(m: { id: string; dataKeyWrapped: string; displayNameEnc: string }) {
  try {
    return openForMother(m.dataKeyWrapped, m.id, m.displayNameEnc).split(" ")[0] ?? "";
  } catch {
    return "";
  }
}

/* ------------------------------- family access ------------------------------- */
export const DEMO_FAMILY_UID = "demo-family";

/** Mother grants a trusted family member access (demo: the shared demo family account). */
export async function linkFamily(s: Session | null, relation = "family"): Promise<Result<{ linkId: string }>> {
  if (s?.role !== "mother" || !s.motherId) return deny();
  const m = await mother(s.motherId);
  if (!m) return notFound();
  await prisma.user.upsert({ where: { id: DEMO_FAMILY_UID }, update: {}, create: { id: DEMO_FAMILY_UID, role: "family", displayName: "Demo family member" } });
  const existing = await prisma.familyLink.findFirst({ where: { motherId: m.id, familyUserId: DEMO_FAMILY_UID, revokedAt: null } });
  const link = existing ?? (await prisma.familyLink.create({ data: { motherId: m.id, familyUserId: DEMO_FAMILY_UID, relation: relation.slice(0, 40) } }));
  if (!existing) await audit({ actorId: s.uid, role: s.role, action: "family.linked", entity: "FamilyLink", entityId: link.id, motherRef: m.pseudoId });
  return { status: existing ? 200 : 201, body: { linkId: link.id } };
}

export async function listFamilyLinks(s: Session | null) {
  if (s?.role !== "mother" || !s.motherId) return deny();
  const links = await prisma.familyLink.findMany({ where: { motherId: s.motherId }, orderBy: { createdAt: "desc" }, include: { familyUser: { select: { displayName: true } } } });
  return { status: 200 as const, body: { links: links.map((l) => ({ id: l.id, name: l.familyUser.displayName, relation: l.relation, active: !l.revokedAt, createdAt: l.createdAt, revokedAt: l.revokedAt })) } };
}

/** Revocation is immediate: every family read checks `revokedAt: null`. */
export async function revokeFamily(s: Session | null, linkId: string): Promise<Result<{ ok: true }>> {
  if (s?.role !== "mother" || !s.motherId) return deny();
  const link = await prisma.familyLink.findUnique({ where: { id: linkId } });
  if (!link || link.motherId !== s.motherId) return notFound();
  if (!link.revokedAt) {
    await prisma.familyLink.update({ where: { id: linkId }, data: { revokedAt: new Date() } });
    const m = await mother(s.motherId);
    await audit({ actorId: s.uid, role: s.role, action: "family.revoked", entity: "FamilyLink", entityId: linkId, motherRef: m?.pseudoId ?? null });
  }
  return { status: 200, body: { ok: true } };
}

async function activeFamilyMotherIds(uid: string) {
  return (await prisma.familyLink.findMany({ where: { familyUserId: uid, revokedAt: null }, select: { motherId: true } })).map((l) => l.motherId);
}

/** Family dashboard data: first names, connection status and ONLY family-directed support requests. */
export async function familyOverview(s: Session | null) {
  if (s?.role !== "family") return deny();
  const ids = await activeFamilyMotherIds(s.uid);
  const mothers = await prisma.mother.findMany({ where: { id: { in: ids } }, select: { id: true, dataKeyWrapped: true, displayNameEnc: true } });
  const reqs = await prisma.supportRequest.findMany({ where: { motherId: { in: ids }, kind: "family" }, orderBy: { createdAt: "desc" }, take: 50 });
  const byId = new Map(mothers.map((m) => [m.id, m]));
  return {
    status: 200 as const,
    body: {
      mothers: mothers.map((m) => ({ id: m.id, firstName: nameOf(m) })),
      requests: reqs.map((r) => {
        const m = byId.get(r.motherId)!;
        let message: string | null = null;
        try {
          message = r.messageEnc ? openForMother(m.dataKeyWrapped, m.id, r.messageEnc) : null;
        } catch {
          message = null;
        }
        return { id: r.id, motherId: r.motherId, firstName: nameOf(m), message, status: r.status, createdAt: r.createdAt, acknowledgedAt: r.acknowledgedAt };
      }),
    },
  };
}

/* ------------------------------ support requests ------------------------------ */
const KINDS = new Set(["family", "callback", "asha"]);

export async function createSupportRequest(s: Session | null, kind: string, message: string): Promise<Result<{ id: string; crisis: boolean }>> {
  if (s?.role !== "mother" || !s.motherId) return deny();
  if (!KINDS.has(kind)) return { status: 400, body: { error: "bad_kind" } };
  const m = await mother(s.motherId);
  if (!m) return notFound();
  if (kind === "family" && !(await prisma.familyLink.findFirst({ where: { motherId: m.id, revokedAt: null } }))) return { status: 409, body: { error: "no_family_link" } };
  if (kind === "asha" && !m.ashaId) return { status: 409, body: { error: "no_asha_assigned" } };
  const text = message.trim().slice(0, 1000);
  // Safety first: any free text from the mother goes through the existing crisis screen (escalates on its own).
  const screened = text ? await screenText(m.id, text, "chat") : null;
  const req = await prisma.supportRequest.create({
    data: { motherId: m.id, kind, messageEnc: text ? sealForMother(m.dataKeyWrapped, m.id, text) : null },
  });
  await audit({ actorId: s.uid, role: s.role, action: `support.${kind}.requested`, entity: "SupportRequest", entityId: req.id, motherRef: m.pseudoId });
  return { status: 201, body: { id: req.id, crisis: !!screened?.safety.crisis } };
}

export async function listSupportRequests(s: Session | null) {
  if (!s) return deny();
  let where: Record<string, unknown>;
  if (s.role === "mother" && s.motherId) where = { motherId: s.motherId };
  else if (s.role === "family") where = { motherId: { in: await activeFamilyMotherIds(s.uid) }, kind: "family" };
  else if (s.role === "asha") where = { kind: "asha", mother: { ashaId: s.uid } };
  else if (isStaff(s)) where = { kind: "callback" };
  else return deny();
  const rows = await prisma.supportRequest.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { mother: { select: { id: true, pseudoId: true, dataKeyWrapped: true, displayNameEnc: true } } } });
  return {
    status: 200 as const,
    body: {
      requests: rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        status: r.status,
        createdAt: r.createdAt,
        acknowledgedAt: r.acknowledgedAt,
        mother: { id: r.mother.id, firstName: nameOf(r.mother) },
        // the message is shown to whoever the mother addressed it to, and to herself
        message: (() => {
          try {
            return r.messageEnc ? openForMother(r.mother.dataKeyWrapped, r.mother.id, r.messageEnc) : null;
          } catch {
            return null;
          }
        })(),
      })),
    },
  };
}

export async function acknowledgeSupportRequest(s: Session | null, id: string): Promise<Result<{ ok: true }>> {
  if (!s) return deny();
  const r = await prisma.supportRequest.findUnique({ where: { id }, include: { mother: { select: { pseudoId: true, ashaId: true } } } });
  if (!r) return notFound();
  const allowed =
    (r.kind === "family" && s.role === "family" && (await activeFamilyMotherIds(s.uid)).includes(r.motherId)) ||
    (r.kind === "callback" && isStaff(s)) ||
    (r.kind === "asha" && s.role === "asha" && r.mother.ashaId === s.uid);
  if (!allowed) return deny();
  if (r.status !== "acknowledged") {
    await prisma.supportRequest.update({ where: { id }, data: { status: "acknowledged", acknowledgedAt: new Date(), acknowledgedBy: s.uid } });
    await audit({ actorId: s.uid, role: s.role, action: `support.${r.kind}.acknowledged`, entity: "SupportRequest", entityId: id, motherRef: r.mother.pseudoId });
  }
  return { status: 200, body: { ok: true } };
}

/* -------------------------------- ASHA follow-ups -------------------------------- */
export async function createFollowUp(s: Session | null, input: { motherId: string; note: string; alertId?: string; dueAt?: string }): Promise<Result<{ id: string; assignedToId: string }>> {
  if (!isStaff(s)) return deny();
  const m = await mother(input.motherId);
  if (!m) return notFound();
  if (!m.ashaId) return { status: 409, body: { error: "no_asha_assigned" } };
  const note = input.note.trim().slice(0, 1000);
  if (!note) return { status: 400, body: { error: "note_required" } };
  const t = await prisma.followUpTask.create({
    data: { motherId: m.id, assignedToId: m.ashaId, createdById: s!.uid, note, alertId: input.alertId ?? null, dueAt: input.dueAt ? new Date(input.dueAt) : null },
  });
  await audit({ actorId: s!.uid, role: s!.role, action: "followup.assigned", entity: "FollowUpTask", entityId: t.id, motherRef: m.pseudoId, meta: { alertId: input.alertId ?? null } });
  return { status: 201, body: { id: t.id, assignedToId: m.ashaId } };
}

export async function listFollowUps(s: Session | null, motherId?: string) {
  if (!s) return deny();
  let where: Record<string, unknown>;
  if (s.role === "asha") where = { assignedToId: s.uid };
  else if (isStaff(s)) where = motherId ? { motherId } : {};
  else return deny();
  const rows = await prisma.followUpTask.findMany({ where, orderBy: [{ status: "desc" }, { createdAt: "desc" }], take: 200, include: { mother: { select: { id: true, dataKeyWrapped: true, displayNameEnc: true } }, assignedTo: { select: { displayName: true } } } });
  return {
    status: 200 as const,
    body: { tasks: rows.map((t) => ({ id: t.id, motherId: t.motherId, firstName: nameOf(t.mother), note: t.note, status: t.status, dueAt: t.dueAt, createdAt: t.createdAt, completedAt: t.completedAt, completionNote: t.completionNote, assignedTo: t.assignedTo.displayName, alertId: t.alertId })) },
  };
}

export async function completeFollowUp(s: Session | null, id: string, note: string): Promise<Result<{ ok: true }>> {
  if (s?.role !== "asha") return deny();
  const t = await prisma.followUpTask.findUnique({ where: { id }, include: { mother: { select: { pseudoId: true } } } });
  if (!t) return notFound();
  if (t.assignedToId !== s.uid) return deny("not_assigned");
  if (t.status !== "done") {
    await prisma.followUpTask.update({ where: { id }, data: { status: "done", completedAt: new Date(), completionNote: note.trim().slice(0, 1000) || null } });
    await audit({ actorId: s.uid, role: s.role, action: "followup.completed", entity: "FollowUpTask", entityId: id, motherRef: t.mother.pseudoId });
  }
  return { status: 200, body: { ok: true } };
}

/* --------------------------------- appointments --------------------------------- */
export async function createAppointment(s: Session | null, input: { motherId: string; at: string; kind?: string; note?: string }): Promise<Result<{ id: string }>> {
  if (!isStaff(s)) return deny();
  const m = await mother(input.motherId);
  if (!m) return notFound();
  const at = new Date(input.at);
  if (Number.isNaN(at.getTime())) return { status: 400, body: { error: "bad_date" } };
  const a = await prisma.appointment.create({ data: { motherId: m.id, clinicianId: s!.uid, at, kind: input.kind === "call" ? "call" : "visit", note: input.note?.slice(0, 500) ?? null } });
  await audit({ actorId: s!.uid, role: s!.role, action: "appointment.scheduled", entity: "Appointment", entityId: a.id, motherRef: m.pseudoId });
  return { status: 201, body: { id: a.id } };
}

export async function listAppointments(s: Session | null, motherId?: string) {
  if (!s) return deny();
  let where: Record<string, unknown>;
  if (s.role === "mother" && s.motherId) where = { motherId: s.motherId, status: "scheduled", at: { gte: new Date(Date.now() - 86_400_000) } };
  else if (isStaff(s)) where = motherId ? { motherId } : {};
  else return deny();
  const rows = await prisma.appointment.findMany({ where, orderBy: { at: "asc" }, take: 200, include: { mother: { select: { id: true, dataKeyWrapped: true, displayNameEnc: true } } } });
  return { status: 200 as const, body: { appointments: rows.map((a) => ({ id: a.id, motherId: a.motherId, firstName: nameOf(a.mother), at: a.at, kind: a.kind, status: a.status, note: s.role === "mother" ? null : a.note })) } };
}

export async function updateAppointment(s: Session | null, id: string, input: { at?: string; status?: "scheduled" | "cancelled" }): Promise<Result<{ ok: true }>> {
  if (!isStaff(s)) return deny();
  const a = await prisma.appointment.findUnique({ where: { id }, include: { mother: { select: { pseudoId: true } } } });
  if (!a) return notFound();
  const data: { at?: Date; status?: string } = {};
  if (input.at) {
    const at = new Date(input.at);
    if (Number.isNaN(at.getTime())) return { status: 400, body: { error: "bad_date" } };
    data.at = at;
  }
  if (input.status) data.status = input.status;
  await prisma.appointment.update({ where: { id }, data });
  await audit({ actorId: s!.uid, role: s!.role, action: input.status === "cancelled" ? "appointment.cancelled" : "appointment.rescheduled", entity: "Appointment", entityId: id, motherRef: a.mother.pseudoId });
  return { status: 200, body: { ok: true } };
}
