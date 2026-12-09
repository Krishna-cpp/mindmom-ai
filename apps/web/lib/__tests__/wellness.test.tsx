import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GardenArt } from "@/components/mom/garden-art";
import { breathPhase } from "../services/breathing";
import { bloomCount, recordWellnessSession, rememberGardenDays } from "../services/garden";
import { list, remove, save } from "../services/journal";

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
});

afterEach(() => vi.unstubAllGlobals());

describe("wellness garden", () => {
  it("grows with distinct check-in days and completed sessions", () => {
    expect(bloomCount(2)).toBe(2);
    expect(bloomCount(3)).toBe(3);
    recordWellnessSession();
    recordWellnessSession();
    expect(bloomCount(3)).toBe(5);
    expect(bloomCount(4)).toBe(6);
  });

  it("remembers previously seen days when the server window advances", () => {
    expect(rememberGardenDays("mom", ["2026-10-01", "2026-10-01", "2026-10-02"])).toBe(2);
    expect(rememberGardenDays("mom", ["2026-10-02", "2026-12-08"])).toBe(3);
    expect(rememberGardenDays("another-mom", [])).toBe(0);
  });

  it("renders one bloom per unit, with a maximum of sixty in lightweight SVG", () => {
    const render = (blooms: number) => renderToStaticMarkup(<GardenArt blooms={blooms} label="Garden" />);
    expect(render(7).match(/data-bloom=/g)).toHaveLength(7);
    const full = render(100);
    expect(full.match(/data-bloom=/g)).toHaveLength(60);
    expect(Buffer.byteLength(full)).toBeLessThan(50_000);
    expect(full).not.toContain("<canvas");
  });
});

describe("breathing phase", () => {
  it("counts down through all four Box phases and loops", () => {
    expect(breathPhase("box", 0)).toEqual({ phase: "in", secondsLeft: 4 });
    expect(breathPhase("box", 3)).toEqual({ phase: "in", secondsLeft: 1 });
    expect(breathPhase("box", 4)).toEqual({ phase: "hold", secondsLeft: 4 });
    expect(breathPhase("box", 8)).toEqual({ phase: "out", secondsLeft: 4 });
    expect(breathPhase("box", 12)).toEqual({ phase: "hold", secondsLeft: 4 });
    expect(breathPhase("box", 16)).toEqual({ phase: "in", secondsLeft: 4 });
  });

  it("counts down through the Calm 4–7–8 boundaries and loops", () => {
    expect(breathPhase("calm", 0)).toEqual({ phase: "in", secondsLeft: 4 });
    expect(breathPhase("calm", 4)).toEqual({ phase: "hold", secondsLeft: 7 });
    expect(breathPhase("calm", 10)).toEqual({ phase: "hold", secondsLeft: 1 });
    expect(breathPhase("calm", 11)).toEqual({ phase: "out", secondsLeft: 8 });
    expect(breathPhase("calm", 18)).toEqual({ phase: "out", secondsLeft: 1 });
    expect(breathPhase("calm", 19)).toEqual({ phase: "in", secondsLeft: 4 });
  });
});

describe("device journal", () => {
  it("saves, edits, searches, filters and deletes via localStorage", async () => {
    await save({ text: "A quiet afternoon", mood: "steady" });
    await save({ text: "A quiet walk", mood: "light" });
    expect(await list("QUIET")).toHaveLength(2);
    const [entry] = await list("afternoon", "steady");
    expect(entry).toMatchObject({ text: "A quiet afternoon", mood: "steady" });
    await save({ id: entry!.id, text: "An early bedtime", mood: "low" });
    expect(await list("afternoon")).toEqual([]);
    expect(await list("", "steady")).toEqual([]);
    expect(await list("bedtime", "low")).toEqual([expect.objectContaining({ id: entry!.id, at: entry!.at, updatedAt: expect.any(String) })]);
    await remove(entry!.id);
    expect(await list()).toEqual([expect.objectContaining({ text: "A quiet walk" })]);
  });
});
