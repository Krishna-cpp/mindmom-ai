/**
 * "Needs urgent help" — the one mother-side action that FAILS OPEN.
 *
 * Normal access rules apply (mother → self, ASHA → assigned mothers). But if an ASHA presses
 * help-now for a mother NOT assigned to her (stale assignment, covering for a colleague,
 * a neighbour's emergency), refusing would block an emergency. So instead we:
 *   - still create the hard_crisis alert and notify on-call (escalateHard),
 *   - write NOTHING else to the mother's record (no check-in, no EPDS, no score),
 *   - audit-log "unassigned_crisis_override" so a supervisor reviews why it happened.
 * Check-ins and EPDS from unassigned ASHAs remain 403.
 */
import { prisma } from "../db";
import { audit } from "../audit";
import { authorizeMother } from "../access";
import { escalateHard } from "../escalation";
import type { Session } from "../rbac";

export type HelpNowResult =
  | { status: 201; body: { ok: true; alertId: string; created: boolean; trustedContactNotified: boolean; override: boolean } }
  | { status: 403 | 404; body: { error: string } };

export async function handleHelpNow(s: Session | null, motherId: string): Promise<HelpNowResult> {
  const allowed = await authorizeMother(s, motherId, "help-now", { roles: ["mother", "asha"], auditDenial: false });
  let override = false;
  if (!allowed) {
    if (s?.role !== "asha") {
      await authorizeMother(s, motherId, "help-now", { roles: ["mother", "asha"] }); // logs the denial
      return { status: 403, body: { error: "forbidden" } };
    }
    const m = await prisma.mother.findUnique({ where: { id: motherId }, select: { pseudoId: true } });
    if (!m) return { status: 404, body: { error: "not_found" } };
    override = true;
    await audit({
      actorId: s.uid,
      role: s.role,
      action: "unassigned_crisis_override",
      entity: "Mother",
      entityId: motherId,
      motherRef: m.pseudoId,
      meta: { route: "help-now", reason: "not_assigned", review: "required" },
    });
  }
  const r = await escalateHard({
    motherId,
    source: s!.role === "asha" ? "asha" : "help_button",
    safety: { crisis: true, firedBy: ["help_button"], matches: override ? ["unassigned_asha_override"] : [] },
  });
  return { status: 201, body: { ok: true, ...r, override } };
}
