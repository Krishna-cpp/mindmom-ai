import { afterEach, expect, it, vi } from "vitest";
import { getQuality } from "../webgl";

afterEach(() => vi.unstubAllGlobals());

it.each([
  { label: "desktop", support: "hardware", width: 1440, cap: 8000, mirrored: true },
  { label: "mobile", support: "hardware", width: 390, cap: 3000, mirrored: false },
  { label: "software renderer", support: "software", width: 1440, cap: 3000, mirrored: false },
] as const)("$label keeps every scene within its particle budget", ({ support, width, cap, mirrored }) => {
  vi.stubGlobal("window", { innerWidth: width });
  vi.stubGlobal("navigator", { hardwareConcurrency: 8, deviceMemory: 8 });
  const quality = getQuality(support);

  expect(!quality.low).toBe(mirrored);
  expect(quality.sculpt * (mirrored ? 2 : 1) + quality.motes).toBeLessThanOrEqual(cap);
  expect(quality.orb).toBeLessThanOrEqual(cap);
  if (support === "software") expect(quality.dpr[1]).toBeLessThan(1);
});
