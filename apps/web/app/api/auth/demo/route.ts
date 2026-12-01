/** Prototype role login (demo only). Production: hospital OIDC for staff, OTP/ABHA for mothers. */
import { z } from "zod";
import { Role } from "@mindmom/shared";
import { cookies } from "next/headers";
import { json, zodError, getSession } from "@/lib/http";
import { SESSION_COOKIE, signSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

const Body = z.object({ role: Role, motherId: z.string().optional(), name: z.string().max(80).optional() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const { role, motherId, name } = parsed.data;
  if (role === "mother" && motherId) {
    const exists = await prisma.mother.findUnique({ where: { id: motherId }, select: { id: true } });
    if (!exists) return json({ error: "unknown_mother" }, 404);
  }
  // ASHAs get a distinct identity per name so assignment checks are meaningful on a shared demo.
  const slug = (name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const uid = role === "asha" && slug ? `demo-asha-${slug}` : `demo-${role}`;
  const user = await prisma.user.upsert({
    where: { id: uid },
    update: {},
    create: { id: uid, role, displayName: name ?? `Demo ${role}` },
  });
  const token = signSession({ uid: user.id, role, motherId, name: user.displayName });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
  return json({ ok: true, role, motherId: motherId ?? null });
}

export async function GET() {
  return json({ session: await getSession() });
}

export async function DELETE() {
  (await cookies()).delete(SESSION_COOKIE);
  return json({ ok: true });
}
