/** "I need help now" button — always a hard trigger; fails open for unassigned ASHAs (see lib/services/help-now). */
import { z } from "zod";
import { json, zodError, getSession } from "@/lib/http";
import { handleHelpNow } from "@/lib/services/help-now";

const Body = z.object({ motherId: z.string() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const r = await handleHelpNow(await getSession(), parsed.data.motherId);
  return json(r.body, r.status);
}
