import type { LLMProvider } from "./types";
import { MockProvider } from "./mock";

let cached: LLMProvider | null = null;

/** Returns the configured provider. Mock unless LLM_PROVIDER=anthropic AND a key is present. */
export async function getLLM(): Promise<LLMProvider> {
  if (cached) return cached;
  const wantAnthropic = process.env.LLM_PROVIDER === "anthropic" && !!process.env.ANTHROPIC_API_KEY;
  if (wantAnthropic) {
    const { AnthropicProvider } = await import("./anthropic");
    cached = new AnthropicProvider(process.env.ANTHROPIC_API_KEY, process.env.ANTHROPIC_MODEL);
  } else {
    cached = new MockProvider();
  }
  return cached;
}

export { guardReply, SAFE_FALLBACK } from "./guardrails";
export type { ChatTurn, CompanionContext, JudgeVerdict, LLMProvider } from "./types";
