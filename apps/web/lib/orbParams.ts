export type OrbState = "idle" | "listening" | "processing" | "speaking" | "muted" | "ended";
export interface OrbParams { radius: number; noise: number; swirl: number; pulse: number; pulseF: number; ring: number; dim: number; bright: number; size: number }
// Each state reshapes the same particles: expand, contract, band into rings, pulse.
export const ORB_TARGETS: Record<OrbState, OrbParams> = {
  idle:       { radius: 1.0,  noise: 0.05, swirl: 0.15, pulse: 0.03, pulseF: 1.6, ring: 0,    dim: 0.9,  bright: 1.0,  size: 1.0 },
  listening:  { radius: 1.16, noise: 0.18, swirl: 0.45, pulse: 0.06, pulseF: 5.0, ring: 0,    dim: 1.0,  bright: 1.2,  size: 1.15 },
  processing: { radius: 0.8,  noise: 0.04, swirl: 2.4,  pulse: 0.02, pulseF: 3.0, ring: 0.85, dim: 0.95, bright: 1.1,  size: 0.9 },
  speaking:   { radius: 1.04, noise: 0.1,  swirl: 0.3,  pulse: 0.16, pulseF: 9.0, ring: 0,    dim: 1.0,  bright: 1.35, size: 1.2 },
  muted:      { radius: 0.95, noise: 0.02, swirl: 0.03, pulse: 0,    pulseF: 1.0, ring: 0,    dim: 0.38, bright: 0.7,  size: 0.9 },
  ended:      { radius: 0.7,  noise: 0,    swirl: 0,    pulse: 0,    pulseF: 1.0, ring: 0,    dim: 0.22, bright: 0.6,  size: 0.8 },
};
