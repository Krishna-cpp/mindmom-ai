import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});

test("mobile controls stay reachable with reduced motion", async ({ page }) => {
  await page.goto("/");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(page.locator(".team-lake-still")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);

  const demo = await page.request.get("/api/demo");
  expect(demo.ok()).toBeTruthy();
  const data = await demo.json() as { personas: Array<{ id: string; motherId: string | null }> };
  const motherId = data.personas.find(({ id }) => id === "meera")?.motherId;
  expect(motherId).toBeTruthy();
  const login = await page.request.post("/api/auth/demo", { data: { role: "mother", motherId } });
  expect(login.ok()).toBeTruthy();
  await page.goto("/mom/companion");
  const help = page.getByRole("link", { name: "Get help now", exact: true });
  await expect(help).toBeVisible();
  await help.focus();
  await expect(help).toBeFocused();
  const helpBox = await help.boundingBox();
  expect(helpBox!.x).toBeGreaterThanOrEqual(0);
  expect(helpBox!.x + helpBox!.width).toBeLessThanOrEqual(390);
  await expect(page.locator("canvas")).toHaveCount(0);

  await page.goto("/demo");
  const tour = page.getByRole("link", { name: "Start the 3-minute tour" });
  await expect(tour).toBeVisible();
  const tourBox = await tour.boundingBox();
  expect(tourBox!.x).toBeGreaterThanOrEqual(0);
  expect(tourBox!.x + tourBox!.width).toBeLessThanOrEqual(390);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
