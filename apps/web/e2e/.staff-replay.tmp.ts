import { request } from "@playwright/test";
(async () => {
  const r = await request.newContext({ baseURL: "http://localhost:3000" });
  await r.post("/api/auth/demo", { data: { role: "clinician" } });
  const m = await (await r.post("/api/demo", { data: { action: "replay", persona: "meera", day: 44 }, timeout: 180_000 })).json();
  console.log(m.motherId, m.day, (m.events ?? []).length);
})();
