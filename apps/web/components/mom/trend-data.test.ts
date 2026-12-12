import { describe, expect, it } from "vitest";
import { daysCheckedInInWindow, series } from "./trend-data";

describe("mother insight history", () => {
  it("counts distinct days in the API's 12-week history window", () => {
    const days = [
      { at: "2026-10-18T03:30:00.000Z", mood: 5, sleep: 4, energy: 3, mode: "voice" },
      { at: "2026-10-18T14:30:00.000Z", mood: 4, sleep: 4, energy: 4, mode: "text" },
      { at: "2026-10-19T03:30:00.000Z", mood: 3, sleep: 3, energy: 4, mode: "text" },
    ];
    expect(daysCheckedInInWindow(days)).toBe(2);
  });

  it("fits a seeded seven-day history across the insight chart", () => {
    const days = Array.from({ length: 7 }, (_, index) => ({
      at: new Date(Date.UTC(2026, 9, 18 + index, 3, 30)).toISOString(),
      mood: index % 5 + 1,
      sleep: null,
      energy: null,
      mode: "text",
    }));
    const points = series(days, "mood", 14, new Date(days.at(-1)!.at));
    expect(points.filter((point) => point.value != null)).toHaveLength(7);
    expect(points.at(-1)?.value).toBe(2);
  });
});
