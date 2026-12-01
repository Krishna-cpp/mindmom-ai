/**
 * Mother-level authorisation that needs the database (ASHA assignment).
 * - mother: only herself
 * - asha:   only mothers whose ashaId === her uid (enrolled by / assigned to her)
 * - staff:  per RBAC permission
 * Every denial is written to the audit log (who tried, which mother, which route).
 */
import { prisma } from "./db";
import { audit } from "./audit";
import { can, type Permission, type Session } from "./rbac";

export async function authorizeMother(
  s: Session | null,
  motherId: string,
  route: string,
  opts: { roles?: Session["role"][]; staffPerm?: Permission; auditDenial?: boolean } = {},
): Promise<boolean> {
  const roles = opts.roles;
  let ok = false;
  let reason = "no_session";
  if (s) {
    if (roles && !roles.includes(s.role)) reason = "role_not_allowed";
    else if (s.role === "mother") {
      ok = s.motherId === motherId;
      reason = "not_self";
    } else if (s.role === "asha") {
      const m = await prisma.mother.findUnique({ where: { id: motherId }, select: { ashaId: true } });
      ok = !!m && m.ashaId === s.uid;
      reason = m ? "not_assigned" : "unknown_mother";
    } else {
      ok = can(s, opts.staffPerm ?? "mother:read_any");
      reason = "missing_permission";
    }
  }
  if (!ok && opts.auditDenial !== false) {
    const m = await prisma.mother.findUnique({ where: { id: motherId }, select: { pseudoId: true } }).catch(() => null);
    await audit({
      actorId: s?.uid ?? "anonymous",
      role: s?.role ?? "none",
      action: "access.denied",
      entity: "Mother",
      entityId: motherId,
      motherRef: m?.pseudoId ?? null,
      meta: { route, reason },
    }).catch(() => {});
  }
  return ok;
}
