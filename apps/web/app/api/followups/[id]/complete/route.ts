import { z } from "zod";
import { json, zodError, getSession } from "@/lib/http";
import * as care from "@/lib/care";

const send = (r: { status: number; body: unknown }) => json(r.body, r.status);
type Ctx = { params: Promise<{ id: string }> };

const Body = z.object({ note: z.string().max(1000).default("") });
export async function POST(req: Request, { params }: Ctx) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return zodError(p.error);
  return send(await care.completeFollowUp(await getSession(), (await params).id, p.data.note));
}
