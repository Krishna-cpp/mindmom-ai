export type WebGLSupport = "hardware" | "software" | "unavailable";

export function detectWebGL(): WebGLSupport {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return "unavailable";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software|basic render driver/i.test(renderer) ? "software" : "hardware";
  } catch {
    return "unavailable";
  }
}

export interface Quality {
  low: boolean;
  sculpt: number;
  orb: number;
  grass: number;
  lavender: number;
  flowers: number;
  motes: number;
  dpr: [number, number];
}

export function getQuality(support: Exclude<WebGLSupport, "unavailable">): Quality {
  // CPU rendering spends most of its time shading pixels. Keep the lake and orb
  // on the same path with a smaller drawing buffer and without reflections.
  if (support === "software") {
    return { low: true, sculpt: 1800, orb: 2100, grass: 800, lavender: 65, flowers: 26, motes: 160, dpr: [0.5, 0.65] };
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const low = window.innerWidth < 768 || (nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4;
  return low
    ? { low, sculpt: 2700, orb: 2600, grass: 2200, lavender: 90, flowers: 40, motes: 260, dpr: [0.75, 1.3] }
    : { low, sculpt: 3500, orb: 6500, grass: 3600, lavender: 320, flowers: 130, motes: 800, dpr: [0.85, 1.5] };
}
