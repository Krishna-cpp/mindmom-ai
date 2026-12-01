import { describe, expect, it } from "vitest";
import { estimatePitch, extractProsody } from "./features";
import { ProsodyFeatures } from "@mindmom/shared";

const SR = 16000;
function tone(freq: number, sec: number, amp = 0.3, vibratoHz = 0, vibratoDepth = 0) {
  const n = Math.round(sec * SR);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const f = freq * (1 + vibratoDepth * Math.sin((2 * Math.PI * vibratoHz * i) / SR));
    phase += (2 * Math.PI * f) / SR;
    // add harmonics so it resembles voice
    out[i] = amp * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.25 * Math.sin(3 * phase)) / 1.75;
  }
  return out;
}
const silence = (sec: number) => new Float32Array(Math.round(sec * SR)).map(() => (Math.random() - 0.5) * 1e-4);
const concat = (...xs: Float32Array[]) => {
  const out = new Float32Array(xs.reduce((s, x) => s + x.length, 0));
  let o = 0;
  for (const x of xs) {
    out.set(x, o);
    o += x.length;
  }
  return out;
};

describe("on-device prosody extraction", () => {
  it("estimates pitch within 3% for 120 Hz and 220 Hz voiced tones", () => {
    for (const f of [120, 220]) {
      const p = estimatePitch(tone(f, 0.04), SR)!;
      expect(Math.abs(p - f) / f).toBeLessThan(0.03);
    }
  });

  it("returns null pitch for silence", () => {
    expect(estimatePitch(silence(0.04), SR)).toBeNull();
  });

  it("produces a schema-valid vector with no raw audio", () => {
    const f = extractProsody(concat(tone(200, 1), silence(0.5), tone(210, 1)), { sampleRate: SR });
    expect(ProsodyFeatures.safeParse(f).success).toBe(true);
    expect(JSON.stringify(f).length).toBeLessThan(1000); // only numbers leave the phone
  });

  it("pause ratio rises with longer pauses; pitch variability rises with intonation", () => {
    const fluent = extractProsody(concat(tone(200, 1.5, 0.3, 3, 0.15), silence(0.2), tone(200, 1.5, 0.3, 3, 0.15)), { sampleRate: SR });
    const flat = extractProsody(concat(tone(200, 0.8), silence(1.2), tone(200, 0.8), silence(1.2), tone(200, 0.8)), { sampleRate: SR });
    expect(flat.pauseRatio).toBeGreaterThan(fluent.pauseRatio);
    expect(fluent.pitchStdHz!).toBeGreaterThan(flat.pitchStdHz!);
  });
});
