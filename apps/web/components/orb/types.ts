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
