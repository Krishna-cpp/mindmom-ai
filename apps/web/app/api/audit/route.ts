import { prisma } from "@/lib/db";
import { json, error, getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { verifyChain } from "@/lib/audit";

/** Admin/clinician: recent audit entries + chain integrity check. */
export async function GET(req: Request) {
  const s = await getSession();
  if (!can(s, "audit:read") && !can(s, "alert:act")) return error(403, "forbidden");
  const motherRef = new URL(req.url).searchParams.get("motherRef");
  const rows = await prisma.auditLog.findMany({
    where: motherRef ? { motherRef } : {},
    orderBy: { id: "desc" },
    take: 100,
  });
  return json({
    integrity: await verifyChain(),
    entries: rows.map((r) => ({ ...r, id: r.id.toString() })),
  });
}
