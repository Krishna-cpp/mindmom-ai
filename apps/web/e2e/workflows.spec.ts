/**
 * The three connected workflows, end to end across roles (each role in its own browser context = its own session).
 *   BASE_URL=http://localhost:3000 npx playwright test e2e/workflows.spec.ts
 * 1. Check-in → alert → clinician assigns ASHA follow-up → ASHA completes → clinician sees "Completed".
 * 2. Mother sends a family support request → family acknowledges → mother's request shows acknowledged.
 * 3. ASHA offline check-in → sync → the clinician sees the new check-in.
 */
import { expect, test, type Browser } from "@playwright/test";
import { trackMother } from "./cleanup";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const CONSENT = { questionnaire: true, textJournal: true, voiceFeatures: true, transcripts: false, wearable: false, shareSnippets: true, research: false, trustedContact: true };
test.setTimeout(240_000);

async function ashaWithMother(browser: Browser, pin?: string) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  expect((await page.request.post(`${BASE}/api/auth/demo`, { data: { role: "asha", name: "Sunita" } })).ok()).toBeTruthy();
  const name = `Test${Date.now() % 1_000_000}`;
  const enrol = await page.request.post(`${BASE}/api/mothers`, {
    data: { displayName: name, locale: "en", ageBand: "25-29", region: "rural", literacyProxy: "low", deliveryDate: new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10), consent: CONSENT, enrolledBy: "asha", ...(pin ? { pin } : {}) },
  });
  expect(enrol.status(), await enrol.text()).toBe(201);
  const { motherId } = (await enrol.json()) as { motherId: string };
  trackMother(motherId);
  return { ctx, page, name, motherId };
}

async function as(browser: Browser, data: Record<string, unknown>, viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  expect((await page.request.post(`${BASE}/api/auth/demo`, { data })).ok()).toBeTruthy();
  return { ctx, page };
}

test("1 · check-in → alert → clinician assigns ASHA follow-up → ASHA completes → clinician sees completed", async ({ browser }) => {
  const asha = await ashaWithMother(browser);
  const mom = await as(browser, { role: "mother", motherId: asha.motherId }, { width: 390, height: 844 });

  // the mother's weekly check-in raises an alert (EPDS item 10 is a hard trigger, model-independent)
  const epds = await mom.page.request.post(`${BASE}/api/epds`, { data: { motherId: asha.motherId, at: new Date().toISOString(), items: [2, 2, 2, 2, 1, 2, 2, 2, 1, 1], locale: "en" } });
  expect(epds.ok(), await epds.text()).toBeTruthy();

  // clinician sees her and assigns a follow-up from the care plan
  const clin = await as(browser, { role: "clinician", name: "E2E Clinician" });
  const alerts = (await (await clin.page.request.get(`${BASE}/api/alerts`)).json()) as { alerts: Array<{ mother: { id: string }; kind: string }> };
  expect(alerts.alerts.some((a) => a.mother.id === asha.motherId && a.kind === "hard_crisis")).toBeTruthy();
  await clin.page.goto(`${BASE}/clinic/m/${asha.motherId}`, { timeout: 120_000 });
  const plan = clin.page.getByTestId("care-plan");
  await expect(plan).toBeVisible({ timeout: 60_000 });
  await plan.getByLabel("Follow-up note for ASHA").fill("Home visit within 48 hours, please.");
  await plan.getByTestId("assign-followup").click();
  await expect(plan.getByTestId("followup-status").first()).toHaveText("Open");

  // her ASHA sees the task and completes it
  await asha.page.goto(`${BASE}/asha`, { timeout: 120_000 });
  const task = asha.page.getByTestId("asha-task").filter({ hasText: "Home visit within 48 hours" }).first();
  await expect(task).toBeVisible({ timeout: 30_000 });
  await task.getByTestId("asha-task-complete").click();
  await task.getByRole("textbox").fill("Visited. Family is helping at night.");
  await task.getByTestId("asha-task-done").click();
  await expect(task).toBeHidden();

  // the clinician sees it completed, with the ASHA's note
  await clin.page.reload();
  await expect(clin.page.getByTestId("care-plan").getByTestId("followup-status").first()).toHaveText("Completed", { timeout: 30_000 });
  await expect(clin.page.getByTestId("care-plan")).toContainText("Visited. Family is helping at night.");

  // a different ASHA cannot complete it (server-enforced)
  const other = await as(browser, { role: "asha", name: "Other Asha" });
  const tasks = (await (await clin.page.request.get(`${BASE}/api/followups?motherId=${asha.motherId}`)).json()) as { tasks: Array<{ id: string }> };
  expect((await other.page.request.post(`${BASE}/api/followups/${tasks.tasks[0]!.id}/complete`, { data: { note: "" } })).status()).toBe(403);

  for (const c of [asha.ctx, mom.ctx, clin.ctx, other.ctx]) await c.close();
});

test("2 · family support request → family acknowledges → mother sees it acknowledged; family has no clinical access", async ({ browser }) => {
  const asha = await ashaWithMother(browser);
  const mom = await as(browser, { role: "mother", motherId: asha.motherId }, { width: 390, height: 844 });
  expect((await mom.page.request.post(`${BASE}/api/family/links`, { data: {} })).ok()).toBeTruthy();

  const text = `Could you take the baby this evening? ${Date.now() % 100000}`;
  await mom.page.goto(`${BASE}/mom/support`, { timeout: 120_000 });
  await mom.page.getByText("Trusted family member").click();
  await mom.page.getByLabel(/Optional message/).first().fill(text);
  await mom.page.getByTestId("support-send-family").click();
  await expect(mom.page.getByRole("status").filter({ hasText: "Your trusted person will see it" })).toBeVisible();

  const fam = await as(browser, { role: "family" }, { width: 390, height: 844 });
  await fam.page.goto(`${BASE}/family`, { timeout: 120_000 });
  const req = fam.page.getByTestId("family-request").filter({ hasText: text });
  await expect(req).toBeVisible({ timeout: 30_000 });
  await req.getByTestId("family-ack").click();
  await expect(req).toBeHidden();
  await expect(fam.page.getByTestId("family-acked").filter({ hasText: text.slice(0, 40) })).toBeVisible();

  const mine = (await (await mom.page.request.get(`${BASE}/api/support`)).json()) as { requests: Array<{ message: string | null; status: string }> };
  expect(mine.requests.find((r) => r.message === text)?.status).toBe("acknowledged");

  // family is 403 on every clinical endpoint
  for (const url of [`/api/alerts`, `/api/mothers/${asha.motherId}`, `/api/mothers/${asha.motherId}/drift`, `/api/followups`, `/api/appointments`, `/api/audit`]) {
    expect((await fam.page.request.get(`${BASE}${url}`)).status(), url).toBe(403);
  }
  for (const c of [asha.ctx, mom.ctx, fam.ctx]) await c.close();
});

test("3 · ASHA offline check-in → sync → clinician sees it", async ({ browser }) => {
  const asha = await ashaWithMother(browser, "2468");
  await asha.page.goto(`${BASE}/asha`, { timeout: 180_000 });
  await asha.page.getByTestId("asha-mother").filter({ hasText: asha.name }).click();
  for (const d of "2468") await asha.page.getByTestId(`pin-${d}`).click();
  await asha.page.getByTestId("asha-start-checkin").click();

  await asha.ctx.setOffline(true);
  await asha.page.getByTestId("rate-mood-2").click();
  await asha.page.getByTestId("rate-sleep-2").click();
  await asha.page.getByTestId("rate-energy-2").click();
  await asha.page.getByTestId("asha-submit-checkin").click();
  await expect(asha.page.getByTestId("asha-queue")).toBeVisible();

  const clin = await as(browser, { role: "clinician", name: "E2E Clinician" });
  const before = (await (await clin.page.request.get(`${BASE}/api/mothers/${asha.motherId}`)).json()) as { checkIns?: unknown[]; days?: unknown[] };
  const countBefore = (before.checkIns ?? before.days ?? []).length;

  await asha.ctx.setOffline(false);
  await expect(asha.page.getByTestId("asha-queue")).toBeHidden({ timeout: 30_000 });

  await expect
    .poll(async () => {
      const d = (await (await clin.page.request.get(`${BASE}/api/mothers/${asha.motherId}`)).json()) as { checkIns?: unknown[]; days?: unknown[] };
      return (d.checkIns ?? d.days ?? []).length;
    }, { timeout: 20_000 })
    .toBeGreaterThan(countBefore);
  await clin.page.goto(`${BASE}/clinic/m/${asha.motherId}`, { timeout: 120_000 });
  await expect(clin.page.getByText(asha.name).first()).toBeVisible({ timeout: 60_000 });
  for (const c of [asha.ctx, clin.ctx]) await c.close();
});
