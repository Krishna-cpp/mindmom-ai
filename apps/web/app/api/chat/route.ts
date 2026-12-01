/**
 * Companion chat. Order of operations (fail-safe):
 *   1. Deterministic + model safety screen on the mother's message. Crisis → the LLM is NOT called;
 *      the client hands over to the crisis screen.
 *   2. LLM reply (mock or Claude). Any error → warm fallback.
 *   3. Output guardrail (forbidden content) + safety screen on the reply itself.
 */
import { z } from "zod";
import { json, error, zodError, getSession, canAccessMother } from "@/lib/http";
import { screenText } from "@/lib/escalation";
import { getLLM, guardReply, SAFE_FALLBACK } from "@/lib/llm";
import { assessTextSync } from "@/lib/safety";

const Body = z.object({
  motherId: z.string(),
  locale: z.enum(["en", "hi", "kn"]).default("en"),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) })).min(1).max(40),
});

// Simple per-mother rate limit (prototype; in-memory).
const hits = new Map<string, number[]>();
function rateLimited(id: string, max = 20, windowMs = 60_000) {
  const now = Date.now();
  const arr = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(id, arr);
  return arr.length > max;
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const b = parsed.data;
  const s = await getSession();
  if (!canAccessMother(s, b.motherId) || s!.role !== "mother") return error(403, "forbidden");
  if (rateLimited(b.motherId)) return error(429, "slow_down");

  const last = [...b.messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const screened = await screenText(b.motherId, last, "chat");
  if (screened.safety.crisis) {
    return json({ crisis: true, reply: null, alertId: screened.escalation?.alertId ?? null });
  }

  const llm = await getLLM();
  let raw = "";
  try {
    raw = await llm.companionReply(b.messages, { locale: b.locale });
  } catch (e) {
    console.warn("[chat] llm failed, using fallback:", String(e));
    raw = SAFE_FALLBACK[b.locale];
  }
  const guarded = guardReply(raw, b.locale);
  // Belt and braces: the reply itself must not contain crisis language.
  const replySafe = !assessTextSync(guarded.text).crisis;
  return json({
    crisis: false,
    reply: replySafe ? guarded.text : SAFE_FALLBACK[b.locale],
    provider: llm.name,
    guard: guarded.ok && replySafe ? "pass" : "replaced",
  });
}
