import { defineConfig, devices } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.spec\.ts/,
  timeout: 180_000,
  retries: 0,
  globalTeardown: "./e2e/cleanup.ts",
  use: {
    baseURL: BASE,
    ...devices["iPhone 14"],
    browserName: "chromium",
    permissions: ["microphone"],
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
  },
  webServer: process.env.BASE_URL
    ? undefined
    : { command: "pnpm dev", url: BASE, reuseExistingServer: true, timeout: 180_000 },
});
