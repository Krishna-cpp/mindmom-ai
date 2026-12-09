import { z } from "zod";
import { json, zodError, getSession } from "@/lib/http";
import * as care from "@/lib/care";

const send = (r: { status: number; body: unknown }) => json(r.body, r.status);

/** Non-urgent support requests. Urgent help stays on /api/help-now. */
export async function GET() {
  return send(await care.listSupportRequests(await getSession()));
}
const Body = z.object({ kind: z.enum(["family", "callback", "asha"]), message: z.string().max(1000).default("") });
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return zodError(p.error);
  return send(await care.createSupportRequest(await getSession(), p.data.kind, p.data.message));
}
