/**
 * Claude provider. Model is configurable via ANTHROPIC_MODEL (default claude-sonnet-5-5).
 * The judge uses structured outputs so its verdict is always schema-valid JSON.
 */
import Anthropic from "@anthropic-ai/sdk";
import { COMPANION_SYSTEM, JUDGE_SYSTEM } from "./prompts";
import type { ChatTurn, CompanionContext, JudgeVerdict, LLMProvider } from "./types";
import { redact } from "./redact";

const LANG_NAME = { en: "English", hi: "Hindi", kn: "Kannada" } as const;

export class AnthropicProvider implements LLMProvider {
  readonly name = "anthropic";
  private client: Anthropic;
  private model: string;

  constructor(apiKey?: string, model?: string) {
    this.client = new Anthropic(apiKey ? { apiKey } : {});
    this.model = model || process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  }

  async companionReply(history: ChatTurn[], ctx: CompanionContext, signal?: AbortSignal): Promise<string> {
    const res = await this.client.messages.create(
      {
        model: this.model,
        max_tokens: 1024,
        output_config: { effort: "low" },
        system: [
          { type: "text", text: COMPANION_SYSTEM, cache_control: { type: "ephemeral" } },
          {
            type: "text",
            text: `Her preferred app language is ${LANG_NAME[ctx.locale]}.${ctx.weeksPostpartum ? ` She is about ${ctx.weeksPostpartum} weeks postpartum.` : ""}`,
          },
        ],
        messages: history.slice(-12).map((t) => ({ role: t.role, content: redact(t.content, ctx.firstName ? [ctx.firstName] : []) })),
      },
      { signal, timeout: 15_000 },
    );
    if (res.stop_reason === "refusal") return "";
    return res.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
  }

  async judgeCrisis(text: string, signal?: AbortSignal): Promise<JudgeVerdict> {
    const res = await this.client.messages.create(
      {
        model: this.model,
        max_tokens: 1024,
        output_config: {
          effort: "low",
          format: {
            type: "json_schema",
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["crisis", "confidence", "reason"],
              properties: {
                crisis: { type: "boolean" },
                confidence: { type: "number" },
                reason: { type: "string" },
              },
            },
          },
        },
        system: JUDGE_SYSTEM,
        messages: [{ role: "user", content: `Message:\n"""${redact(text.slice(0, 2000))}"""` }],
      },
      { signal, timeout: 8_000 },
    );
    // A refusal on a safety-judging request is treated as "escalate" (fail safe).
    if (res.stop_reason === "refusal") return { crisis: true, confidence: 0.5, reason: "judge refused; failing safe" };
    const raw = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const parsed = JSON.parse(raw) as Partial<JudgeVerdict>;
    return { crisis: !!parsed.crisis, confidence: Number(parsed.confidence) || 0, reason: String(parsed.reason ?? "") };
  }
}
