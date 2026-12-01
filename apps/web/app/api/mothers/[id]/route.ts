/**
 * GET    — mother detail. Staff: full clinical view (scores, explanations, EPDS items, consented snippets).
 *          Mother: her own gentle view (no score, no tier — by design; see docs/PRIVACY_ETHICS.md).
 * DELETE — "Delete my data": hard-deletes all rows (cascade), which destroys her wrapped data key
 *          (crypto-shredding any residual ciphertext), deletes FHIR resources, leaves a PII-free tombstone in the audit log.
 */
import { prisma } from "@/lib/db";
import { json, error, getSession, canAccessMother } from "@/lib/http";
import { can } from "@/lib/rbac";
import { openForMother } from "@/lib/crypto";
import { audit } from "@/lib/audit";
import { currentConsent } from "@/lib/consent";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = await getSession();
  if (!canAccessMother(s, id)) return error(403, "forbidden");
  const m = await prisma.mother.findUnique({ where: { id } });
  if (!m) return error(404, "not_found");
  const open = (t: string | null) => {
    if (!t) return null;
    try {
      return openForMother(m.dataKeyWrapped, m.id, t);
    } catch {
      return null;
    }
  };
  const consent = await currentConsent(id);
  const since = new Date(Date.now() - 84 * 86_400_000);
  const [checkIns, epds] = await Promise.all([
    prisma.checkIn.findMany({ where: { motherId: id, at: { gte: since } }, orderBy: { at: "asc" } }),
    prisma.epdsResponse.findMany({ where: { motherId: id }, orderBy: { at: "asc" } }),
  ]);
  const base = {
    id: m.id,
    pseudoId: m.pseudoId,
    name: open(m.displayNameEnc),
    locale: m.locale,
    deliveryDate: m.deliveryDate,
    consent,
  };

  if (s!.role === "mother") {
    // Her view: gentle trends only. No probabilities, tiers or EPDS totals.
    return json({
      ...base,
      days: checkIns.map((c) => ({ at: c.at, mood: c.mood, sleep: c.sleep, energy: c.energy, mode: c.mode })),
      lastEpdsAt: epds.at(-1)?.at ?? null,
    });
  }

  const [scores, alerts, snippets] = await Promise.all([
    prisma.riskScore.findMany({ where: { motherId: id }, orderBy: { at: "asc" } }),
    prisma.alert.findMany({ where: { motherId: id }, orderBy: { createdAt: "desc" }, include: { actions: { orderBy: { createdAt: "desc" } } } }),
    consent.shareSnippets && can(s, "snippet:read")
      ? prisma.evidenceSnippet.findMany({ where: { checkIn: { motherId: id } }, orderBy: { createdAt: "desc" }, take: 8, include: { checkIn: { select: { at: true } } } })
      : Promise.resolve([]),
  ]);
  await audit({ actorId: s!.uid, role: s!.role, action: "mother.viewed", entity: "Mother", entityId: id, motherRef: m.pseudoId });
  return json({
    ...base,
    ageBand: m.ageBand,
    region: m.region,
    literacyProxy: m.literacyProxy,
    persona: m.persona,
    checkIns: checkIns.map((c) => ({ at: c.at, mood: c.mood, sleep: c.sleep, energy: c.energy, mode: c.mode, prosody: c.prosody, wearable: c.wearable })),
    epds: epds.map((e) => ({ at: e.at, items: e.items, total: e.total, anxietySub: e.anxietySub, item10: e.item10, translationValidated: e.translationValidated })),
    scores: scores.map((r) => ({ at: r.at, probability: r.probability, ciLow: r.ciLow, ciHigh: r.ciHigh, tier: r.tier, modelVersion: r.modelVersion, explanations: r.explanations, drift: r.drift })),
    alerts,
    snippets: snippets.map((sn) => ({ id: sn.id, at: sn.checkIn.at, text: open(sn.textEnc) })),
  });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = await getSession();
  // Only the mother herself (or admin acting on a verified request) may erase.
  if (!s || !((s.role === "mother" && s.motherId === id) || s.role === "admin")) return error(403, "forbidden");
  const m = await prisma.mother.findUnique({ where: { id }, select: { pseudoId: true } });
  if (!m) return error(404, "not_found");

  let fhirDeleted = 0;
  try {
    const { deleteFhirForMother } = await import("@/lib/fhir/client");
    fhirDeleted = await deleteFhirForMother(m.pseudoId);
  } catch {
    /* FHIR disabled/unavailable — recorded in tombstone */
  }
  await prisma.mother.delete({ where: { id } }); // cascades every child table; wrapped DEK is gone with the row
  await audit({ actorId: s.uid, role: s.role, action: "mother.erased", entity: "Mother", entityId: "erased", motherRef: m.pseudoId, meta: { fhirDeleted } });
  return json({ ok: true, erased: true, fhirDeleted });
}
