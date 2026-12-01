/**
 * Triage queue. Ordering = severity (kind) × SLA breach × time-since-flag.
 * Staff only. Returns pseudonymous display + decrypted first name for the care team.
 */
import { prisma } from "@/lib/db";
import { json, error, getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { openForMother } from "@/lib/crypto";

const KIND_WEIGHT = { hard_crisis: 1000, elevated: 300, drift: 200, watch: 50 } as const;

export async function GET(req: Request) {
  const s = await getSession();
  if (!can(s, "alert:read")) return error(403, "forbidden");
  const url = new URL(req.url);
  const status = url.searchParams.get("status") ?? "active";
  const alerts = await prisma.alert.findMany({
    where: status === "all" ? {} : status === "active" ? { status: { in: ["open", "acknowledged", "escalated"] } } : { status: status as never },
    include: {
      mother: { select: { id: true, pseudoId: true, displayNameEnc: true, dataKeyWrapped: true, locale: true, ageBand: true, region: true, deliveryDate: true, ashaId: true } },
      actions: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  const motherIds = [...new Set(alerts.map((a) => a.motherId))];
  const latestScores = await prisma.riskScore.findMany({
    where: { motherId: { in: motherIds } },
    orderBy: { at: "desc" },
    distinct: ["motherId"],
  });
  const scoreBy = new Map(latestScores.map((r) => [r.motherId, r]));
  const now = Date.now();
  const rows = alerts.map((a) => {
    const overdueMin = Math.max(0, (now - a.slaDueAt.getTime()) / 60_000);
    const ageMin = (now - a.createdAt.getTime()) / 60_000;
    const priority = KIND_WEIGHT[a.kind] + (a.status === "open" ? 100 : 0) + Math.min(overdueMin, 600) + Math.min(ageMin / 60, 48);
    const sc = scoreBy.get(a.motherId);
    let name = a.mother.pseudoId;
    try {
      name = openForMother(a.mother.dataKeyWrapped, a.mother.id, a.mother.displayNameEnc);
    } catch {
      /* keep pseudoId */
    }
    return {
      id: a.id,
      kind: a.kind,
      status: a.status,
      createdAt: a.createdAt,
      slaDueAt: a.slaDueAt,
      overdue: overdueMin > 0 && a.status === "open",
      trigger: a.trigger,
      priority,
      lastAction: a.actions[0] ? { type: a.actions[0].type, at: a.actions[0].createdAt } : null,
      mother: {
        id: a.mother.id,
        pseudoId: a.mother.pseudoId,
        name,
        locale: a.mother.locale,
        ageBand: a.mother.ageBand,
        region: a.mother.region,
        weeksPostpartum: Math.max(0, Math.floor((now - a.mother.deliveryDate.getTime()) / (7 * 86_400_000))),
      },
      latestScore: sc ? { tier: sc.tier, probability: sc.probability, ciLow: sc.ciLow, ciHigh: sc.ciHigh, at: sc.at } : null,
    };
  });
  rows.sort((a, b) => b.priority - a.priority);
  return json({ alerts: rows, generatedAt: new Date().toISOString() });
}
