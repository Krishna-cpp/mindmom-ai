import { expect, test } from "@playwright/test";
import { trackMother } from "./cleanup";

/**
 * Mother app happy path + the hard safety trigger:
 * onboarding (creates a mother) → text check-in → weekly EPDS with item 10 = "Hardly ever" → /crisis.
 */
test("onboarding → text check-in → EPDS item 10 'Hardly ever' lands on /crisis", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "NEXT_LOCALE", value: "en", url: baseURL! }]);
  await page.goto("/mom");

  // Onboarding
  await page.getByTestId("lang-en").click();
  await page.getByTestId("lang-continue").click();
  await page.getByTestId("ob-begin").click();
  await page.getByTestId("ob-about-next").click();
  await page.locator("#ob-name").fill("E2E Mother");
  await page.locator("#ob-baby").fill(new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10));
  await page.getByTestId("ob-profile-next").click();
  await page.getByRole("radio", { name: "25–29" }).click();
  await page.getByRole("radio", { name: /I read easily/ }).click();
  await page.getByTestId("ob-you-next").click();
  // defaults: questionnaire + journal + voice features on; research/transcripts off
  await expect(page.getByTestId("consent-research").getByRole("switch")).toHaveAttribute("aria-checked", "false");
  await page.getByTestId("ob-create").click();
  await page.getByTestId("ob-first-checkin").click();

  // Text check-in
  await page.getByRole("radio", { name: /Write/ }).click();
  await page.getByTestId("journal").fill("Long night, but my sister helped with the baby this morning.");
  await page.getByTestId("text-continue").click();
  await page.getByTestId("rate-mood").getByRole("radio").nth(2).click();
  await page.getByTestId("rate-sleep").getByRole("radio").nth(1).click();
  await page.getByTestId("rate-energy").getByRole("radio").nth(2).click();
  await page.getByTestId("checkin-submit").click();
  await expect(page.getByTestId("checkin-done")).toBeVisible();
  const motherId = await page.evaluate(() => localStorage.getItem("mm_mother_id"));
  trackMother(motherId);
  expect(motherId).toBeTruthy();

  // Weekly EPDS — items 1–9 first option, item 10 "Hardly ever" (score 1 → hard trigger)
  await page.goto("/mom/epds");
  await page.getByTestId("epds-start").click();
  for (let i = 0; i < 9; i++) {
    await expect(page.getByText(`Question ${i + 1} of 10`)).toBeVisible();
    await page.getByRole("radiogroup").getByRole("radio").first().click();
  }
  await expect(page.getByText("Question 10 of 10")).toBeVisible();
  await page.getByRole("radio", { name: "Hardly ever", exact: true }).click();
  await page.getByTestId("epds-submit").click();

  await page.waitForURL(/\/crisis/);
  await expect(page.getByRole("heading", { name: /carry this alone/i })).toBeVisible();
  // never shows a score
  await expect(page.getByText(/score/i)).toHaveCount(0);
});
