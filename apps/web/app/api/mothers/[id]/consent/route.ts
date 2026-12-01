import { ConsentScopes } from "@mindmom/shared";
import { json, error, zodError, getSession, canAccessMother } from "@/lib/http";
import { currentConsent, recordConsent } from "@/lib/consent";
import { prisma } from "@/lib/db";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = await getSession();
  if (!canAccessMother(s, id)) return error(403, "forbidden");
  const history = await prisma.consentRecord.findMany({ where: { motherId: id }, orderBy: { grantedAt: "desc" } });
  return json({ current: await currentConsent(id), history });
}

/** Only the mother changes her consent (revocable any time). */
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = await getSession();
  if (!s || s.role !== "mother" || s.motherId !== id) return error(403, "forbidden");
  const parsed = ConsentScopes.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const rec = await recordConsent(id, parsed.data, s.uid, s.role);
  return json({ ok: true, consentId: rec.id, current: await currentConsent(id) });
}
