/**
 * Clinician console E2E: a hard safety trigger reaches the queue live, and R marks it reviewed.
 *
 *   BASE_URL=http://localhost:3000 npx playwright test e2e/clinic.spec.ts
 *
 * 1. A mother enrols (separate browser context = her own session cookie).
 * 2. A clinician opens /clinic and waits for the SSE stream to be live.
 * 3. The mother submits an EPDS with item 10 > 0 (hard trigger, model-independent).
 * 4. Within 5 s the flag appears in the queue via SSE, with crisis styling.
 * 5. Selecting it and pressing R marks it reviewed (optimistic UI + server state).
 */
import { expect, test } from "@playwright/test";
import { trackMother } from "./cleanup";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const CONSENT = {
  questionnaire: true,
  textJournal: true,
  voiceFeatures: false,
  transcripts: false,
  wearable: false,
  shareSnippets: false,
  research: false,
  trustedContact: false,
};

test.use({ viewport: { width: 1440, height: 900 } });
test.setTimeout(180_000);

test("EPDS item-10 flag arrives live with urgent styling; R marks it reviewed", async ({ browser }) => {
  // --- mother (own context) ---
  const motherCtx = await browser.newContext();
  const name = `E2E Asha ${Date.now().toString(36)}`;
  const enrol = await motherCtx.request.post(`${BASE}/api/mothers`, {
    data: {
      displayName: name,
      locale: "en",
      ageBand: "25-29",
      region: "urban",
      literacyProxy: "high",
      deliveryDate: new Date(Date.now() - 5 * 7 * 86_400_000).toISOString().slice(0, 10),
      consent: CONSENT,
    },
  });
  expect(enrol.ok(), await enrol.text()).toBeTruthy();
  const { motherId } = (await enrol.json()) as { motherId: string };
  trackMother(motherId);

  // --- clinician ---
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const login = await page.request.post(`${BASE}/api/auth/demo`, { data: { role: "clinician", name: "E2E Clinician" } });
  expect(login.ok()).toBeTruthy();
  await page.goto(`${BASE}/clinic`, { timeout: 120_000 });
  await expect(page.locator("[data-live=live]")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("queue")).toBeVisible();
  // the new mother has no flag yet
  await expect(page.locator("[data-row]", { hasText: name })).toHaveCount(0);

  // --- hard trigger: EPDS item 10 = 1 ---
  const epds = await motherCtx.request.post(`${BASE}/api/epds`, {
    data: { motherId, at: new Date().toISOString(), items: [1, 1, 1, 1, 0, 1, 1, 1, 0, 1], locale: "en" },
  });
  expect(epds.ok(), await epds.text()).toBeTruthy();
  const sentAt = Date.now();

  // --- appears within 5 s via SSE (the console does not poll) ---
  const row = page.locator("[data-row][data-kind=hard_crisis]", { hasText: name });
  await expect(row).toBeVisible({ timeout: 5_000 });
  console.log(`flag visible after ${Date.now() - sentAt} ms`);
  await expect(row).toContainText("EPDS item 10");
  await expect(row).toHaveAttribute("data-status", "open");
  // urgent styling: crisis glyph tone + crisis SLA chip
  await expect(row.locator(".text-tier-urgent").first()).toBeVisible();
  await expect(row).toContainText(/Crisis/);

  // --- select it and press R ---
  const alertId = await row.getAttribute("data-row");
  await row.click();
  await expect(page.getByTestId("detail-panel")).toBeVisible();
  await expect(page.getByTestId("crisis-banner")).toBeVisible({ timeout: 20_000 });
  await page.locator("body").press("r");

  // optimistic: leaves the active queue
  await expect(page.locator(`[data-row="${alertId}"]`)).toHaveCount(0, { timeout: 5_000 });

  // server agrees
  await expect
    .poll(
      async () => {
        const r = await page.request.get(`${BASE}/api/alerts?status=all`);
        const j = (await r.json()) as { alerts: Array<{ id: string; status: string }> };
        return j.alerts.find((a) => a.id === alertId)?.status;
      },
      { timeout: 10_000 },
    )
    .toBe("reviewed");

  // and the audit chain recorded it
  const audit = await page.request.get(`${BASE}/api/audit`);
  const aj = (await audit.json()) as { integrity: { ok: boolean }; entries: Array<{ action: string }> };
  expect(aj.integrity.ok).toBe(true);
  expect(aj.entries.some((e) => e.action === "alert.action.mark_reviewed")).toBe(true);

  await motherCtx.close();
  await ctx.close();
});
