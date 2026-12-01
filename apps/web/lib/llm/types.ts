/** Provider-agnostic LLM interface. Swap providers via LLM_PROVIDER env. */
export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface CompanionContext {
  locale: "en" | "hi" | "kn";
  firstName?: string;
  weeksPostpartum?: number;
}

export interface JudgeVerdict {
  crisis: boolean;
  confidence: number; // 0..1
  reason: string;
}

export interface LLMProvider {
  readonly name: string;
  companionReply(history: ChatTurn[], ctx: CompanionContext, signal?: AbortSignal): Promise<string>;
  judgeCrisis(text: string, signal?: AbortSignal): Promise<JudgeVerdict>;
}
