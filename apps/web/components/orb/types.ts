export type OrbMood = "calm" | "listening" | "success" | "loading";

export interface OrbProps {
  /** 0..1 live level (e.g. mic RMS). Drives displacement + scale. Re-renders on change — for 60fps input use `getAmplitude`. */
  amplitude?: number;
  /** Polled every frame (no React re-render). Return 0..1. Preferred for live mic levels. */
  getAmplitude?: () => number;
  mood?: OrbMood;
  /** px number or any CSS length. Default "100%" (fills parent; parent needs a size). */
  size?: number | string;
  className?: string;
  /** Force the CSS fallback (e.g. in lists / low-power screens). */
  forceFallback?: boolean;
  /** Accessible label; omit for decorative use (aria-hidden). */
  label?: string;
}

/** Per-mood shader parameters. */
export const MOODS: Record<OrbMood, { calm: number; speed: number; freq: number; success: number; breath: number }> = {
  calm: { calm: 0.075, speed: 0.16, freq: 0.8, success: 0, breath: 0.035 },
  listening: { calm: 0.1, speed: 0.34, freq: 0.95, success: 0, breath: 0.02 },
  success: { calm: 0.06, speed: 0.14, freq: 0.7, success: 1, breath: 0.05 },
  loading: { calm: 0.12, speed: 0.6, freq: 1.1, success: 0, breath: 0.015 },
};
