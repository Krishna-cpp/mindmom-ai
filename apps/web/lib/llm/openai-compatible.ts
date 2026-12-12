/** OpenAI-compatible hosted chat provider. No identity/profile fields leave this adapter. */
import { COMPANION_SYSTEM } from "./prompts";
import { redact } from "./redact";
import { MockProvider } from "./mock";
import type { ChatTurn, CompanionContext, JudgeVerdict, LLMProvider } from "./types";

const DEFAULT_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "openai/gpt-oss-120b";

function conversationTextForModel(text: string, knownNames: string[] = []): string {
  return redact(text, knownNames).replace(
    /\b(?:I am|I'm|My name is|Call me|This is)\s+([A-Z][a-z]{1,30})\b/g,
    (_match, name: string) => _match.replace(name, "[name]"),
  );
}

export class OpenAICompatibleProvider implements LLMProvider {
  readonly name = "openai-compatible";
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly model: string;
  private readonly fallback = new MockProvider();

  constructor(config: { baseUrl?: string; apiKey?: string; model?: string } = {}) {
    this.baseUrl = (config.baseUrl || process.env.LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.apiKey = config.apiKey ?? process.env.LLM_API_KEY;
    this.model = config.model || process.env.LLM_MODEL || DEFAULT_MODEL;
  }

  async companionReply(history: ChatTurn[], ctx: CompanionContext, signal?: AbortSignal): Promise<string> {
    if (!this.apiKey) return this.fallback.companionReply(history, ctx);

    const controller = new AbortController();
    const abortFromCaller = () => controller.abort();
    if (signal?.aborted) controller.abort();
    else signal?.addEventListener("abort", abortFromCaller, { once: true });

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error("provider timeout"));
        }, 8_000);
      });
      const response = await Promise.race([
        fetch(`${this.baseUrl}/chat/completions`, {
          method: "POST",
          headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: this.model,
            messages: [
              { role: "system", content: COMPANION_SYSTEM },
              ...history.slice(-12).map((turn) => ({
                role: turn.role,
                content: conversationTextForModel(turn.content, ctx.firstName ? [ctx.firstName] : []),
              })),
            ],
            temperature: 0.5,
          }),
          signal: controller.signal,
        }),
        timeout,
      ]);
      if (!response.ok) return this.fallback.companionReply(history, ctx);
      const data: unknown = await response.json();
      const content = (data as { choices?: Array<{ message?: { content?: unknown } }> })?.choices?.[0]?.message?.content;
      return typeof content === "string" && content.trim()
        ? content.trim()
        : this.fallback.companionReply(history, ctx);
    } catch {
      return this.fallback.companionReply(history, ctx);
    } finally {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener("abort", abortFromCaller);
    }
  }

  /** Crisis judging stays deterministic/offline; the hosted model is reply-only. */
  judgeCrisis(text: string): Promise<JudgeVerdict> {
    return this.fallback.judgeCrisis(text);
  }
}
