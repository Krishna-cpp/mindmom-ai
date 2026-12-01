/**
 * Clinician console roster: every enrolled mother with her latest screening score,
 * last check-in and active flags. Powers /clinic/mothers, the ⌘K "jump to mother"
 * list and the live tier distribution on /clinic/cohort. Staff with mother:read_any only.
 * Names are decrypted for the care team exactly as /api/alerts does.
 */
import { prisma } from "@/lib/db";
import { json, error, getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { openForMother } from "@/lib/crypto";

export const dynamic = "force-dynamic";

const ACTIVE = ["open", "acknowledged", "escalated"] as const;
const KIND_RANK = { hard_crisis: 4, elevated: 3, drift: 2, watch: 1 } as const;

export async function GET() {
  const s = await getSession();
  if (!can(s, "mother:read_any")) return error(403, "forbidden");
  const mothers = await prisma.mother.findMany({
    select: {
      id: true,
      pseudoId: true,
      displayNameEnc: true,
      dataKeyWrapped: true,
      locale: true,
      ageBand: true,
      region: true,
      literacyProxy: true,
      deliveryDate: true,
      persona: true,
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const ids = mothers.map((m) => m.id);
  const [scores, lastCheckIns, alerts] = await Promise.all([
    prisma.riskScore.findMany({ where: { motherId: { in: ids } }, orderBy: { at: "desc" }, distinct: ["motherId"] }),
    prisma.checkIn.findMany({ where: { motherId: { in: ids } }, orderBy: { at: "desc" }, distinct: ["motherId"], select: { motherId: true, at: true } }),
    prisma.alert.findMany({ where: { motherId: { in: ids }, status: { in: [...ACTIVE] } }, select: { motherId: true, kind: true } }),
  ]);
  const scoreBy = new Map(scores.map((r) => [r.motherId, r]));
  const ciBy = new Map(lastCheckIns.map((c) => [c.motherId, c.at]));
  const alertsBy = new Map<string, { count: number; topKind: keyof typeof KIND_RANK | null }>();
  for (const a of alerts) {
    const cur = alertsBy.get(a.motherId) ?? { count: 0, topKind: null };
    cur.count += 1;
    if (!cur.topKind || KIND_RANK[a.kind] > KIND_RANK[cur.topKind]) cur.topKind = a.kind;
    alertsBy.set(a.motherId, cur);
  }
  const now = Date.now();
  return json({
    mothers: mothers.map((m) => {
      let name = m.pseudoId;
      try {
        name = openForMother(m.dataKeyWrapped, m.id, m.displayNameEnc);
      } catch {
        /* keep pseudoId */
      }
      const sc = scoreBy.get(m.id);
      const al = alertsBy.get(m.id);
      return {
        id: m.id,
        pseudoId: m.pseudoId,
        name,
        locale: m.locale,
        ageBand: m.ageBand,
        region: m.region,
        literacyProxy: m.literacyProxy,
        persona: m.persona,
        weeksPostpartum: Math.max(0, Math.floor((now - m.deliveryDate.getTime()) / (7 * 86_400_000))),
        latestScore: sc ? { tier: sc.tier, probability: sc.probability, ciLow: sc.ciLow, ciHigh: sc.ciHigh, at: sc.at } : null,
        lastCheckInAt: ciBy.get(m.id) ?? null,
        activeAlerts: al?.count ?? 0,
        topAlertKind: al?.topKind ?? null,
      };
    }),
    generatedAt: new Date().toISOString(),
  });
}
