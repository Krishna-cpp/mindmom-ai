import { z } from "zod";
import { json, zodError, getSession } from "@/lib/http";
import * as care from "@/lib/care";

const send = (r: { status: number; body: unknown }) => json(r.body, r.status);

/** Mother: list / grant trusted-family access. */
export async function GET() {
  return send(await care.listFamilyLinks(await getSession()));
}
const Body = z.object({ relation: z.string().max(40).optional() });
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return zodError(p.error);
  return send(await care.linkFamily(await getSession(), p.data.relation));
}
