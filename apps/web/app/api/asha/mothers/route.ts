/**
 * ASHA mode: the mothers assigned to the signed-in ASHA worker.
 * Returns only what an ASHA needs to run a home visit. No risk scores, tiers or
 * probabilities ever leave this endpoint. An open alert is surfaced only as a
 * neutral `needsVisit` flag ("worth a visit soon"), never as a severity.
 */
import { prisma } from "@/lib/db";
import { json, error, getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { openForMother } from "@/lib/crypto";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSession();
  if (!s || s.role !== "asha" || !can(s, "mother:read_assigned")) return error(403, "forbidden");

  const mothers = await prisma.mother.findMany({
    where: { ashaId: s.uid },
    select: {
      id: true,
      pseudoId: true,
      displayNameEnc: true,
      dataKeyWrapped: true,
      locale: true,
      deliveryDate: true,
      pinHash: true,
      createdAt: true,
      checkIns: { orderBy: { at: "desc" }, take: 1, select: { at: true } },
      epds: { orderBy: { at: "desc" }, take: 1, select: { at: true } },
      alerts: { where: { status: { in: ["open", "acknowledged", "escalated"] } }, take: 1, select: { id: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const now = Date.now();
  const rows = mothers.map((m) => {
    let name = m.pseudoId;
    try {
      name = openForMother(m.dataKeyWrapped, m.id, m.displayNameEnc);
    } catch {
      /* shredded or unreadable: fall back to the pseudonym */
    }
    return {
      id: m.id,
      name,
      locale: m.locale,
      weeksPostpartum: Math.max(0, Math.floor((now - m.deliveryDate.getTime()) / (7 * 86_400_000))),
      lastCheckInAt: m.checkIns[0]?.at.toISOString() ?? null,
      lastEpdsAt: m.epds[0]?.at.toISOString() ?? null,
      hasPin: !!m.pinHash,
      needsVisit: m.alerts.length > 0,
    };
  });

  await audit({ actorId: s.uid, role: s.role, action: "asha.mothers.listed", entity: "Mother", entityId: "*", meta: { count: rows.length } });
  return json({ mothers: rows, generatedAt: new Date().toISOString() });
}
