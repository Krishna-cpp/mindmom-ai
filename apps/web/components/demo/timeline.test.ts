import { describe, expect, it } from "vitest";
import { layoutPins } from "./timeline";

describe("demo timeline pin layout", () => {
  const x = (d: number) => 20 + d * 19; // ~1040px track over 56 days
  it("Lakshmi: 'Model flags d23' and 'Hard trigger d28' no longer share a row", () => {
    const pins = layoutPins(
      [
        { key: "watch", show: true, day: 9, tone: "watch", label: "Watch", preferLow: true },
        { key: "elevated", show: true, day: 23, tone: "elevated", label: "Model flags" },
        { key: "crisis", show: true, day: 28, tone: "urgent", label: "Hard trigger" },
      ],
      x,
    );
    const e = pins.find((p) => p.key === "elevated")!;
    const c = pins.find((p) => p.key === "crisis")!;
    expect(e.low).not.toBe(c.low);
  });
  it("far-apart pins stay on the top row (Meera d27 / d42)", () => {
    const pins = layoutPins(
      [
        { key: "elevated", show: true, day: 27, tone: "elevated", label: "Model flags" },
        { key: "epds13", show: true, day: 42, tone: "lilac", label: "EPDS ≥ 13" },
      ],
      x,
    );
    expect(pins.every((p) => !p.low)).toBe(true);
  });
});
