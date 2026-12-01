/** "I need help now" button — always a hard trigger. */
import { z } from "zod";
import { json, error, zodError, getSession } from "@/lib/http";
import { authorizeMother } from "@/lib/access";
import { escalateHard } from "@/lib/escalation";

const Body = z.object({ motherId: z.string() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const s = await getSession();
  if (!(await authorizeMother(s, parsed.data.motherId, "help-now", { roles: ["mother", "asha"] }))) return error(403, "forbidden");
  const r = await escalateHard({
    motherId: parsed.data.motherId,
    source: s!.role === "asha" ? "asha" : "help_button",
    safety: { crisis: true, firedBy: ["help_button"], matches: [] },
  });
  return json({ ok: true, ...r }, 201);
}
