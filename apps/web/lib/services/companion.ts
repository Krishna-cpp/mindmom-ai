/** Companion chat: REAL (/api/chat → mock or Claude provider behind guardrails; crisis → deterministic flow). */
import { api } from "./http";

export type Turn = { role: "user" | "assistant"; content: string };
export async function sendMessage(motherId: string, locale: "en" | "hi" | "kn", messages: Turn[]) {
  return api<{ crisis: boolean; reply: string | null; alertId?: string | null; provider?: string }>("/api/chat", { method: "POST", json: { motherId, locale, messages } });
}
/** Spoken replies are SIMULATED: no text-to-speech in the prototype. */
export const spokenRepliesSimulated = true;
