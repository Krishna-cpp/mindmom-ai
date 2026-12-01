/**
 * Demo pipeline: reset → Meera to day 30 raises a soft alert; Lakshmi to day 28 raises a hard crisis.
 *   BASE_URL=http://localhost:3000 npx playwright test e2e/demo.spec.ts
 */
import { expect, test } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
test.setTimeout(240_000);

test("replay drives real escalation", async ({ request }) => {
  expect((await request.post(`${BASE}/api/auth/demo`, { data: { role: "clinician" } })).ok()).toBeTruthy();
  const reset = await request.post(`${BASE}/api/demo`, { data: { action: "reset" }, timeout: 180_000 });
  expect(reset.ok()).toBeTruthy();

  const meera = await (await request.post(`${BASE}/api/demo`, { data: { action: "replay", persona: "meera", day: 30 }, timeout: 120_000 })).json();
  const lakshmi = await (await request.post(`${BASE}/api/demo`, { data: { action: "replay", persona: "lakshmi", day: 28 }, timeout: 120_000 })).json();

  const { alerts } = await (await request.get(`${BASE}/api/alerts?status=all`)).json();
  const kinds = (id: string) => alerts.filter((a: { mother: { id: string } }) => a.mother.id === id).map((a: { kind: string }) => a.kind);
  expect(kinds(meera.motherId).some((k: string) => k === "elevated" || k === "drift")).toBeTruthy();
  expect(kinds(lakshmi.motherId)).toContain("hard_crisis");
});
