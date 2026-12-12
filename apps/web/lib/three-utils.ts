import * as THREE from "three";
// Raw display-space colour for hand-written shaders (no colour-space conversion).
export const hexVec = (h: string) => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
export const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
export const smoothstep = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Shared terrain height so grass, lavender and flowers sit on the ground.
export function groundY(x: number, z: number) {
  const n = Math.sin(x * 0.18) * Math.cos(z * 0.15) * 0.35 + Math.sin(x * 0.07 + z * 0.11) * 0.5;
  const bank = smoothstep(-4, -1.5, z), side = smoothstep(20, 32, Math.abs(x)), far = smoothstep(-40, -55, z);
  const land = Math.max(bank, side, far);
  return -0.9 * (1 - land) + land * (0.15 + n * 0.6) + far * 4;
}
export const WATER_Y = -0.25;
