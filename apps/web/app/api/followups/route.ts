import { z } from "zod";
import { json, zodError, getSession } from "@/lib/http";
import * as care from "@/lib/care";

const send = (r: { status: number; body: unknown }) => json(r.body, r.status);

/** Clinician assigns an ASHA follow-up; ASHA lists her own. */
export async function GET(req: Request) {
  const motherId = new URL(req.url).searchParams.get("motherId") ?? undefined;
  return send(await care.listFollowUps(await getSession(), motherId));
}
const Body = z.object({ motherId: z.string(), note: z.string().min(1).max(1000), alertId: z.string().optional(), dueAt: z.string().optional() });
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return zodError(p.error);
  return send(await care.createFollowUp(await getSession(), p.data));
}
