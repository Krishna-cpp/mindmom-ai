import { expect, test } from "@playwright/test";
import { trackMother } from "./cleanup";

test.use({ reducedMotion: "reduce" });

test("the companion follows microphone controls, saves features and displays a real chat reply", async ({ page }) => {
  const api = page.request;
  expect((await api.post("/api/auth/demo", { data: { role: "mother" } })).ok()).toBeTruthy();
  const enrolled = await api.post("/api/mothers", {
    data: {
      displayName: "Companion browser test",
      locale: "en",
      ageBand: "25-29",
      region: "urban",
      literacyProxy: "high",
      deliveryDate: new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10),
      consent: { questionnaire: true, textJournal: true, voiceFeatures: true, transcripts: false, wearable: false, shareSnippets: false, research: false, trustedContact: false },
    },
  });
  expect(enrolled.status()).toBe(201);
  const { motherId } = await enrolled.json();
  trackMother(motherId);
  expect((await api.post("/api/auth/demo", { data: { role: "mother", motherId } })).ok()).toBeTruthy();
  await page.goto("/mom/companion");
  await expect(page.getByText("Idle", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Start voice check-in", exact: true }).click();
  await expect(page.getByText("Listening", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mute", exact: true }).click();
  await expect(page.getByText("Muted", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Unmute", exact: true }).click();
  await expect(page.getByText("Listening", { exact: true })).toBeVisible();
  await page.waitForTimeout(1200);

  const save = page.waitForResponse((response) => response.url().endsWith("/api/checkins") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  const saved = await save;
  expect(saved.ok()).toBeTruthy();
  const upload = saved.request().postDataJSON();
  expect(upload).toMatchObject({ mode: "voice", prosody: { durationSec: expect.any(Number) } });
  expect(Object.keys(upload).sort()).toEqual(["at", "clientId", "mode", "motherId", "prosody", "source"]);
  await expect(page.getByText("Ended", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Text", exact: true }).click();
  const message = "I had a quiet day and slept well.";
  await page.getByRole("textbox", { name: "How are you feeling?" }).fill(message);
  const chat = page.waitForResponse((response) => response.url().endsWith("/api/chat") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  const replied = await chat;
  expect(replied.ok()).toBeTruthy();
  const { reply } = await replied.json() as { reply: string };
  expect(reply.length).toBeGreaterThan(0);
  await expect(page.getByText("Speaking", { exact: true })).toBeVisible();
  await expect(page.getByRole("log").getByText(reply, { exact: true })).toBeVisible();
});
