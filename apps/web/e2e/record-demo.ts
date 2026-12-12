/**
 * Record the production judge tour at 1440 × 900.
 * Run from the repo root: pnpm --filter web exec tsx e2e/record-demo.ts
 * BASE_URL may target a running synthetic demo stack. The tour writes demo follow-up records.
 */
import { chromium } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { freemem, tmpdir } from "node:os";
import path from "node:path";
import { TOUR_STEPS } from "../lib/demo/tour";

const baseURL = process.env.BASE_URL ?? "http://localhost:3000";
const output = path.resolve(__dirname, "../../../deliverables");
const viewport = { width: 1440, height: 900 };
const holdMs = 16_000;
const minFree = 2 * 1024 ** 3;

async function record() {
  const scratch = await mkdtemp(path.join(tmpdir(), "mindmom-judge-video-"));
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch();

  try {
    const context = await browser.newContext({
      baseURL,
      viewport,
      recordVideo: { dir: scratch, size: viewport },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const video = page.video();
    if (!video) throw new Error("Playwright video was not enabled");
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const started = performance.now();

    try {
      const response = await page.goto("/demo/tour");
      if (!response?.ok()) throw new Error(`Tour returned ${response?.status()}`);
      const next = page.getByRole("button", { name: "Next", exact: true });
      await page.getByTestId("tour-heading").waitFor();

      for (let index = 0; index < TOUR_STEPS.length; index++) {
        if (freemem() < minFree) throw new Error("Free RAM below 2 GB");
        await page.getByText(new RegExp(`^Step ${index + 1} of ${TOUR_STEPS.length}`)).waitFor();
        await page.evaluate(() => document.fonts.ready);
        if (errors.length) throw new Error(errors.join("\n"));
        if (index === TOUR_STEPS.length - 1) {
          await page.getByText("Urgent alert saved for human review.").waitFor();
        }
        await page.waitForTimeout(holdMs);
        if (index < TOUR_STEPS.length - 1) await next.click();
      }
    } finally {
      await context.close();
    }

    if (performance.now() - started > 178_000) throw new Error("Recording exceeded the time budget");
    const raw = await video.path();
    const ffmpeg = spawnSync("ffmpeg", ["-hide_banner", "-version"], { stdio: "ignore", windowsHide: true });
    if (ffmpeg.error && "code" in ffmpeg.error && ffmpeg.error.code === "ENOENT") {
      await copyFile(raw, path.join(output, "MindMom_demo.webm"));
      console.log("Saved deliverables/MindMom_demo.webm (ffmpeg unavailable)");
    } else {
      const mp4 = path.join(scratch, "MindMom_demo.mp4");
      const result = spawnSync("ffmpeg", [
        "-hide_banner", "-loglevel", "error", "-y", "-i", raw,
        "-c:v", "libx264", "-preset", "fast", "-crf", "19",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4,
      ], { stdio: "inherit", windowsHide: true });
      if (result.error || result.status !== 0) throw new Error("ffmpeg could not encode the tour", { cause: result.error });
      await copyFile(mp4, path.join(output, "MindMom_demo.mp4"));
      console.log("Saved deliverables/MindMom_demo.mp4");
    }
    await rm(scratch, { recursive: true, force: true });
  } catch (error) {
    console.error(`Raw recording files, if available: ${scratch}`);
    throw error;
  } finally {
    await browser.close();
  }
}

record().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
