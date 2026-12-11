export function hasWebGL(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}
export interface Quality { low: boolean; sculpt: number; orb: number; grass: number; lavender: number; flowers: number; motes: number; dpr: [number, number] }
// Adaptive tier from viewport, memory and core count. A runtime FPS guard can lower dpr further.
export function getQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const low = window.innerWidth < 768 || (nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4;
  return low
    ? { low, sculpt: 2700, orb: 2600, grass: 2200, lavender: 90, flowers: 40, motes: 260, dpr: [1, 1.5] }
    : { low, sculpt: 3500, orb: 6500, grass: 3600, lavender: 320, flowers: 130, motes: 800, dpr: [1, 1.5] };
}
export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
