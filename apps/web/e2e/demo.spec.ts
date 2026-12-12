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

test("the demo loads the clinician frame once and can reload it", async ({ page }) => {
  const types: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/clinic/") && url.searchParams.has("embed")) types.push(request.resourceType());
  });
  await page.goto("/demo");
  const frame = page.frameLocator('iframe[title="Clinician console"]');
  await expect(frame.getByTestId("mother-detail")).toBeVisible();
  expect(types).toEqual(["document"]);

  await page.getByRole("button", { name: "Reload console" }).click();
  await expect.poll(() => types).toEqual(["document", "document"]);
  await expect(frame.getByTestId("mother-detail")).toBeVisible();
});

test("concurrent replay requests write each synthetic check-in once", async ({ request }) => {
  expect((await request.post("/api/auth/demo", { data: { role: "clinician" } })).ok()).toBeTruthy();
  expect((await request.post("/api/demo", { data: { action: "reset" } })).ok()).toBeTruthy();
  const response = await request.get("/api/demo");
  expect(response.ok()).toBeTruthy();
  const { personas } = await response.json() as { personas: Array<{ id: string; days: Array<{ day: number; checkIn?: object }> }> };
  const day = 27;
  const expected = personas.find(({ id }) => id === "meera")!.days.filter((entry) => entry.day <= day && entry.checkIn).length;
  expect(expected).toBeGreaterThan(0);

  const data = { action: "replay", persona: "meera", day };
  const pair = await Promise.all([request.post("/api/demo", { data }), request.post("/api/demo", { data })]);
  for (const replay of pair) expect(replay.ok()).toBeTruthy();
  const [{ motherId }, { motherId: secondId }] = await Promise.all(pair.map((replay) => replay.json()));
  expect(secondId).toBe(motherId);
  const detail = await request.get(`/api/mothers/${motherId}`);
  expect(detail.ok()).toBeTruthy();
  const { checkIns } = await detail.json() as { checkIns: Array<{ at: string }> };
  expect(checkIns).toHaveLength(expected);
  expect(new Set(checkIns.map(({ at }) => at)).size).toBe(expected);
});
