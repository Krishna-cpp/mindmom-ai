import { z } from "zod";
import { json, zodError, getSession } from "@/lib/http";
import * as care from "@/lib/care";

const send = (r: { status: number; body: unknown }) => json(r.body, r.status);

export async function GET(req: Request) {
  const motherId = new URL(req.url).searchParams.get("motherId") ?? undefined;
  return send(await care.listAppointments(await getSession(), motherId));
}
const Body = z.object({ motherId: z.string(), at: z.string(), kind: z.enum(["visit", "call"]).optional(), note: z.string().max(500).optional() });
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return zodError(p.error);
  return send(await care.createAppointment(await getSession(), p.data));
}
