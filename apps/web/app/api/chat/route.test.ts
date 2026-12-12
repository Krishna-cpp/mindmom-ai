import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ screenText: vi.fn(), getSession: vi.fn(), canAccessMother: vi.fn(), companionReply: vi.fn() }));
vi.mock("@/lib/escalation", () => ({ screenText: mocks.screenText }));
vi.mock("@/lib/http", () => ({
  json: (body: unknown, status = 200) => Response.json(body, { status }),
  error: (status: number, message: string) => Response.json({ error: message }, { status }),
  zodError: () => Response.json({ error: "invalid" }, { status: 400 }),
  getSession: mocks.getSession,
  canAccessMother: mocks.canAccessMother,
}));
vi.mock("@/lib/llm", () => ({
  getLLM: async () => ({ name: "openai-compatible", companionReply: mocks.companionReply }),
  guardReply: (text: string) => ({ ok: true, text }),
  SAFE_FALLBACK: { en: "A safe fallback.", hi: "सुरक्षित उत्तर।", kn: "ಸುರಕ್ಷಿತ ಉತ್ತರ." },
}));

import { POST } from "./route";

describe("chat safety ordering", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ role: "mother", motherId: "mom-1" });
    mocks.canAccessMother.mockReturnValue(true);
    mocks.screenText.mockResolvedValue({ safety: { crisis: true }, escalation: { alertId: "alert-1" } });
  });

  it("returns the crisis handoff without requesting an LLM reply", async () => {
    const request = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ motherId: "mom-1", messages: [{ role: "user", content: "I want to end my life" }] }),
    });
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ crisis: true, reply: null, alertId: "alert-1" });
    expect(mocks.screenText).toHaveBeenCalledWith("mom-1", "I want to end my life", "chat");
    expect(mocks.companionReply).not.toHaveBeenCalled();
  });
});
