import type { LLMProvider } from "./types";
import { MockProvider } from "./mock";

let cached: LLMProvider | null = null;

/** Returns the configured provider, falling back to mock when required configuration is absent. */
export async function getLLM(): Promise<LLMProvider> {
  if (cached) return cached;
  if (process.env.LLM_PROVIDER === "openai-compatible" && process.env.LLM_API_KEY) {
    const { OpenAICompatibleProvider } = await import("./openai-compatible");
    cached = new OpenAICompatibleProvider();
    return cached;
  }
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
