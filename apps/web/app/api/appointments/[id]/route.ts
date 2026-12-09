import { z } from "zod";
import { json, zodError, getSession } from "@/lib/http";
import * as care from "@/lib/care";

const send = (r: { status: number; body: unknown }) => json(r.body, r.status);
type Ctx = { params: Promise<{ id: string }> };

const Body = z.object({ at: z.string().optional(), status: z.enum(["scheduled", "cancelled"]).optional() });
export async function PATCH(req: Request, { params }: Ctx) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return zodError(p.error);
  return send(await care.updateAppointment(await getSession(), (await params).id, p.data));
}
