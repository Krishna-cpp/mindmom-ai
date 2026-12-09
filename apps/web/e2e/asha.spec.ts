/**
 * ASHA mode offline: an assisted check-in done with no network is queued on the device,
 * then syncs automatically when the phone comes back online.
 *   BASE_URL=http://localhost:3000 npx playwright test e2e/asha.spec.ts
 */
import { expect, test } from "@playwright/test";
import { trackMother } from "./cleanup";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
test.setTimeout(240_000);
test.use({ viewport: { width: 390, height: 844 } });

test("offline assisted check-in queues and syncs", async ({ page, context }) => {
  // ASHA session + one assigned mother with PIN 2468 (enrolled via the real API with the ASHA cookie)
  const api = page.request;
  expect((await api.post(`${BASE}/api/auth/demo`, { data: { role: "asha", name: "Sunita" } })).ok()).toBeTruthy();
  const name = `Test${Date.now() % 100000}`;
  const consent = { questionnaire: true, textJournal: true, voiceFeatures: true, transcripts: false, wearable: false, shareSnippets: true, research: false, trustedContact: false };
  const enrol = await api.post(`${BASE}/api/mothers`, {
    data: { displayName: name, locale: "hi", ageBand: "25-29", region: "rural", literacyProxy: "low", deliveryDate: new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10), pin: "2468", consent, enrolledBy: "asha" },
  });
  expect(enrol.status()).toBe(201);
  const { motherId } = await enrol.json();
  trackMother(motherId);

  await page.goto(`${BASE}/asha`, { timeout: 180_000 });
  await page.getByTestId("asha-mother").filter({ hasText: name }).click();
  for (const d of "2468") await page.getByTestId(`pin-${d}`).click(); // verified online → remembered on device
  await page.getByTestId("asha-start-checkin").click();

  await context.setOffline(true);
  await expect(page.getByTestId("asha-online")).toContainText(/Offline|ऑफ़लाइन|ಆಫ್‌ಲೈನ್/);
  await page.getByTestId("rate-mood-3").click();
  await page.getByTestId("rate-sleep-2").click();
  await page.getByTestId("rate-energy-3").click();
  await page.getByTestId("asha-submit-checkin").click();
  await expect(page.getByTestId("asha-saved")).toBeVisible();
  await expect(page.getByTestId("asha-queue")).toBeVisible();

  await context.setOffline(false); // 'online' event → flush()
  await expect(page.getByTestId("asha-queue")).toBeHidden({ timeout: 30_000 });
  const list = await (await api.get(`${BASE}/api/asha/mothers`)).json();
  const m = list.mothers.find((x: { id: string }) => x.id === motherId);
  expect(m.lastCheckInAt).not.toBeNull();
  expect(m).not.toHaveProperty("tier");
});
