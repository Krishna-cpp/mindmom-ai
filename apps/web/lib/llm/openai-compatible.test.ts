import { afterEach, describe, expect, it, vi } from "vitest";
import { OpenAICompatibleProvider } from "./openai-compatible";
import { MockProvider } from "./mock";

const history = [{ role: "user" as const, content: "I'm Meera, call me on +91 98450 12345. I couldn't sleep." }];
const context = { locale: "en" as const, firstName: "Meera", weeksPostpartum: 4 };
const mockReply = () => new MockProvider().companionReply(history, context);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("OpenAI-compatible companion provider", () => {
  it("returns a hosted reply and sends only system and redacted conversation text", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: "That sounds tiring. What helped today?" } }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const provider = new OpenAICompatibleProvider({ baseUrl: "https://llm.example/v1/", apiKey: "test-key", model: "test-model" });

    await expect(provider.companionReply(history, context)).resolves.toBe("That sounds tiring. What helped today?");
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://llm.example/v1/chat/completions");
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe("test-model");
    expect(body.messages[0]).toEqual({ role: "system", content: expect.any(String) });
    expect(body.messages[1].content).not.toMatch(/Meera|98450/);
    expect(JSON.stringify(body)).not.toMatch(/weeksPostpartum|firstName|motherId|Meera|98450/);

    await provider.companionReply([{ role: "user", content: "My name is Lakshmi" }], { locale: "en" });
    const secondBody = JSON.parse(String((fetchMock.mock.calls[1] as [string, RequestInit])[1].body));
    expect(secondBody.messages[1].content).not.toMatch(/Lakshmi/);
  });

  it("silently falls back to the scripted reply on 429", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("rate limited", { status: 429 })));
    const provider = new OpenAICompatibleProvider({ apiKey: "test-key" });
    await expect(provider.companionReply(history, context)).resolves.toBe(await mockReply());
  });

  it("silently falls back after eight seconds", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
    const provider = new OpenAICompatibleProvider({ apiKey: "test-key" });
    const pending = provider.companionReply(history, context);
    await vi.advanceTimersByTimeAsync(8_000);
    await expect(pending).resolves.toBe(await mockReply());
  });
});
