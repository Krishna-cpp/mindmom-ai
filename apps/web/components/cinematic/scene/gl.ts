/**
 * Shared particle renderer: raw WebGL2, one points shader, no three.js (~6 KB gz instead of ~160 KB).
 * Modes:
 *   sculpture: a blooming flower of points (landing); `bloom` 0..1 opens it, gently morphing between sections.
 *   ambient:   sparse drifting motes (mother home background).
 *   orb:       a sphere wrapped in twisted silk ribbons of points, violet-blue → amber (companion). `amplitude` and
 *              `orbState` drive it: idle | listening | thinking | speaking | muted | ended.
 * Budget (docs/REDESIGN_PLAN.md §3): ≤ ~8k points desktop / ~2k mobile, DPR ≤ 1.5, adaptive downgrade from a
 * 1-second FPS sample, paused when the tab is hidden or the canvas is off-screen.
 */
export type SceneMode = "sculpture" | "ambient" | "orb";
export type OrbState = "idle" | "listening" | "thinking" | "speaking" | "muted" | "ended";

const VERT = `#version 300 es
precision highp float;
in vec4 aSeed;
uniform float uTime, uMode, uBloom, uAmp, uAspect, uSize, uDpr, uSpeed, uSpread;
out vec4 vSeed; out float vDepth; out float vRibbon;
const float TAU = 6.2831853;
mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
void main(){
  vSeed = aSeed; vRibbon = 0.;
  vec3 p;
  float t = uTime * uSpeed;
  if (uMode < 0.5) {
    // sculpture: 5-petal bloom, filled (sqrt radius → dense core), + drifting dust
    if (aSeed.w < 0.86) {
      float th = aSeed.x * TAU;
      float petal = pow(abs(cos(2.5 * th)), 0.5);
      float fill = sqrt(aSeed.y);
      float r = (0.12 + 1.05 * petal * fill) * (0.5 + 0.5 * uBloom);
      vRibbon = 1. - fill; // 1 at the core → hot white-pink
      float lift = (aSeed.z - 0.5) * 0.28 * (1. - fill * 0.6) + petal * fill * 0.38 * uBloom;
      p = vec3(cos(th) * r, lift, sin(th) * r);
      p += 0.035 * vec3(sin(t*1.3 + aSeed.z*40.), cos(t*1.1 + aSeed.x*30.), sin(t*0.9 + aSeed.y*20.));
      p = rotX(0.55 - 0.25 * uBloom) * rotY(t * 0.18) * p;
      p.y += 0.12;
    } else {
      vec3 q = vec3(aSeed.x, aSeed.y, aSeed.z) * 2. - 1.;
      p = q * vec3(2.6, 1.7, 1.2);
      p.y += mod(t * 0.04 + aSeed.x, 1.0) * 0.6 - 0.3;
      vRibbon = -1.; // dust
    }
  } else if (uMode < 1.5) {
    // ambient: sparse slow motes across the view
    vec3 q = vec3(aSeed.x, aSeed.y, aSeed.z) * 2. - 1.;
    p = q * vec3(2.6, 1.8, 1.0);
    p.y = mod(p.y + 1.8 + t * 0.03 * (0.5 + aSeed.w), 3.6) - 1.8;
    p.x += 0.05 * sin(t * 0.4 + aSeed.z * 20.);
  } else {
    // orb: six twisted silk ribbons wrapped round a sphere + fine dust inside; amplitude ripples the ribbons
    if (aSeed.w < 0.88) {
      float band = floor(aSeed.y * 6.);
      vRibbon = band;
      float th = (aSeed.x * 0.62 + band * 0.17) * TAU; // each ribbon spans ~60% of a turn → dense silk
      float fl = t * (0.22 + 0.05 * band) * (mod(band, 2.) < 1. ? 1. : -1.);
      float wdt = 0.025 + 0.13 * pow(0.5 + 0.5 * sin(th * 2. + band * 1.7 + fl * 1.3), 3.);
      float across = (fract(aSeed.y * 6.) - 0.5) * wdt;
      float twist = th * 1.5 + band + fl;
      vec3 ring = vec3(cos(th + fl), 0., sin(th + fl));
      vec3 up = vec3(0., 1., 0.);
      vec3 q = ring * cos(across * 2.2) + up * sin(across * 2.2);
      float fold = 0.10 * sin(twist) * (aSeed.z - 0.5) * 2.;
      float r = 0.86 + fold + uAmp * 0.14 * sin(th * 6. + t * 5. + band) + uSpread * 0.03 * (aSeed.z - 0.5);
      p = rotY(band * 0.9) * rotX(band * 0.62 + 0.35 + 0.25 * sin(fl * 0.5 + band)) * (q * r);
    } else {
      // dust: mostly inside the sphere, a few loose sparks just outside the rim
      vec3 dq = normalize(vec3(aSeed.x, aSeed.y, aSeed.z) * 2. - 1. + 0.0001);
      float rr = aSeed.w > 0.95 ? 0.95 + (aSeed.w - 0.95) * 4. : pow(fract(aSeed.w * 7.31), 0.5) * 0.84;
      p = dq * rr;
      vRibbon = -1.;
    }
    p = rotX(0.25) * rotY(t * 0.16) * p;
  }
  float d = 3.2 - p.z;
  vDepth = clamp((p.z + 1.2) / 2.4, 0., 1.);
  float sc = uMode < 0.5 ? 4.4 : 2.55;
  gl_Position = vec4(p.x * sc / (d * uAspect), p.y * sc / d, 0., 1.);
  float s = uMode > 1.5 ? (vRibbon < 0. ? 0.45 : 0.40) : (uMode > 0.5 ? 0.7 : (vRibbon < 0. ? 0.8 : 1.0));
  gl_PointSize = uSize * s * uDpr * (0.55 + aSeed.w * 0.9) / d * 3.2;
}`;

const FRAG = `#version 300 es
precision highp float; // must match the vertex shader: uMode is shared
in vec4 vSeed; in float vDepth; in float vRibbon;
uniform float uMode, uAlpha, uWarm;
uniform vec3 uC1, uC2, uC3, uC4;
out vec4 o;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float l = length(c);
  float a = smoothstep(0.5, 0.12, l) * 0.75 + exp(-l * l * 40.) * 0.5; // solid dot + soft glow
  vec3 col = mix(uC1, uC2, vSeed.z);
  col = mix(col, uC3, smoothstep(0.55, 1.0, vSeed.x) * 0.6);
  float add = 0.;
  if (uMode < 0.5) {
    if (vRibbon < 0.) {
      // dust: half violet sparks, half dark specks floating in the air
      col = vSeed.z > 0.5 ? vec3(0.78, 0.55, 1.0) : vec3(0.20, 0.10, 0.30);
      add = vSeed.z > 0.5 ? 0.6 : 0.;
    } else {
      // saturated magenta-violet with a hot white-pink core
      col = mix(vec3(0.58, 0.20, 0.95), vec3(0.88, 0.30, 0.92), vSeed.z);
      col = mix(col, vec3(1.0, 0.86, 0.98), smoothstep(0.55, 0.95, vRibbon) * 0.85);
      col = mix(col, vec3(1.), step(0.97, vSeed.x) * 0.7);
      add = 0.55;
    }
  } else if (uMode > 1.5) {
    if (vRibbon < 0.) {
      col = mix(vec3(0.35, 0.45, 1.0), vec3(0.55, 0.85, 1.0), vSeed.x) * 0.6; // blue-cyan dust, dimmer than the ribbons
      add = 0.5;
    } else {
      // each ribbon runs violet-blue → magenta → hot amber along its length
      float g = 0.5 + 0.5 * sin(vSeed.x * 6.2831853 + vRibbon * 1.9);
      vec3 cool = mix(vec3(0.42, 0.30, 1.0), vec3(0.78, 0.30, 0.95), vSeed.z);
      vec3 warm = mix(vec3(1.0, 0.45, 0.55), uC4 * 1.15, vSeed.z);
      col = mix(cool, warm, smoothstep(0.25, 0.8, g) * (0.8 + 0.2 * uWarm)) * 1.15;
      col = mix(col, vec3(1.0, 0.90, 0.72), smoothstep(0.94, 1.0, g) * 0.5);
      add = 0.6;
    }
  }
  col = mix(col, vec3(1.), pow(vSeed.w, 8.) * 0.5);
  float alpha = a * uAlpha * (0.45 + 0.55 * vDepth);
  // partly additive: overlapping points build up light like a glowing cloud
  o = vec4(col * alpha, alpha * (1. - add));
}`;

function hex(v: string, fallback: [number, number, number]): [number, number, number] {
  const m = /^#?([0-9a-f]{6})/i.exec(v.trim());
  if (!m) return fallback;
  const n = parseInt(m[1]!, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export interface QualityHint {
  count: number;
  dpr: number;
}

/** Pick a particle budget from device signals (refined later by an FPS sample). */
export function pickQuality(): QualityHint {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = matchMedia("(pointer: coarse)").matches || innerWidth < 768;
  const mem = nav.deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  let count = mobile ? 2000 : 8000;
  if (mem <= 2 || cores <= 2) count = Math.min(count, 1200);
  else if (mem <= 4 && !mobile) count = 5000;
  return { count, dpr: Math.min(devicePixelRatio || 1, 1.5) };
}

/** True when the device should get the static still instead of WebGL. */
export function shouldUseStill(): boolean {
  if (typeof window === "undefined") return true;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return true;
  if ((nav.deviceMemory ?? 4) < 2) return true;
  try {
    const c = document.createElement("canvas");
    return !c.getContext("webgl2");
  } catch {
    return true;
  }
}

export interface SceneOptions {
  mode: SceneMode;
  bloom?: number;
  orbState?: OrbState;
  getAmplitude?: () => number;
}

export class ParticleScene {
  private gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private raf = 0;
  private running = false;
  private visible = true;
  private onScreen = true;
  private count: number;
  private drawCount: number;
  private dpr: number;
  private t0 = performance.now();
  private fpsFrames = 0;
  private fpsStart = 0;
  private opts: Required<Omit<SceneOptions, "getAmplitude">> & { getAmplitude?: () => number };
  private ampSmooth = 0;
  /** `?hq=1`: keep full quality (visual comparison captures in software GL only). */
  private hq = typeof location !== "undefined" && new URLSearchParams(location.search).has("hq");
  private io: IntersectionObserver;
  private onVis = () => {
    this.visible = document.visibilityState === "visible";
    this.sync();
  };

  constructor(private canvas: HTMLCanvasElement, opts: SceneOptions) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) throw new Error("webgl2 unavailable");
    this.gl = gl;
    this.opts = { bloom: 0.2, orbState: "idle", ...opts };
    const q = pickQuality();
    this.count = q.count;
    this.drawCount = q.count;
    this.dpr = q.dpr;

    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    this.prog = prog;
    for (const n of ["uTime", "uMode", "uBloom", "uAmp", "uAspect", "uSize", "uDpr", "uSpeed", "uSpread", "uAlpha", "uWarm", "uC1", "uC2", "uC3", "uC4"]) {
      this.u[n] = gl.getUniformLocation(prog, n);
    }
    const seeds = new Float32Array(this.count * 4);
    let s = 1234567;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aSeed");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const css = getComputedStyle(canvas);
    const pick = (v: string, f: [number, number, number]) => hex(css.getPropertyValue(v), f);
    gl.useProgram(prog);
    gl.uniform3fv(this.u.uC1!, pick("--mm-orb-2", [0.47, 0.39, 0.66]));
    gl.uniform3fv(this.u.uC2!, pick("--mm-orb-1", [0.67, 0.59, 0.84]));
    gl.uniform3fv(this.u.uC3!, pick("--mm-orb-3", [0.91, 0.74, 0.84]));
    gl.uniform3fv(this.u.uC4!, pick("--mm-orb-4", [0.95, 0.65, 0.35]));

    this.io = new IntersectionObserver(([e]) => {
      this.onScreen = !!e?.isIntersecting;
      this.sync();
    });
    this.io.observe(canvas);
    document.addEventListener("visibilitychange", this.onVis);
  }

  update(next: Partial<SceneOptions>) {
    Object.assign(this.opts, next);
  }

  start() {
    this.running = true;
    this.fpsStart = performance.now();
    this.sync();
  }

  private sync() {
    const should = this.running && this.visible && this.onScreen;
    if (should && !this.raf) this.raf = requestAnimationFrame(this.frame);
    if (!should && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private resize() {
    const { canvas } = this;
    const w = Math.round(canvas.clientWidth * this.dpr);
    const h = Math.round(canvas.clientHeight * this.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
    return w / Math.max(1, h);
  }

  private frame = (now: number) => {
    this.raf = 0;
    const { gl, u, opts } = this;
    // adaptive quality: every ~60 frames, while under ~45 fps, halve the particle count (floor 800)
    this.fpsFrames++;
    if (this.fpsFrames === 60) {
      const fps = 60_000 / (now - this.fpsStart);
      if (fps < 45 && this.drawCount > 800 && !this.hq) this.drawCount = Math.max(800, Math.floor(this.drawCount / 2));
      this.fpsFrames = 0;
      this.fpsStart = now;
    }
    const aspect = this.resize();
    const t = (now - this.t0) / 1000;
    const st = opts.orbState;
    const target = st === "muted" || st === "ended" ? 0 : Math.max(0, Math.min(1, opts.getAmplitude?.() ?? (st === "speaking" ? 0.35 + 0.25 * Math.sin(t * 7) : 0)));
    this.ampSmooth += (target - this.ampSmooth) * 0.2;
    const mode = opts.mode === "sculpture" ? 0 : opts.mode === "ambient" ? 1 : 2;
    const speed = st === "thinking" ? 1.8 : st === "listening" ? 1.25 : st === "ended" ? 0.15 : st === "muted" ? 0.4 : 1;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.uniform1f(u.uTime!, t);
    gl.uniform1f(u.uMode!, mode);
    gl.uniform1f(u.uBloom!, opts.bloom);
    gl.uniform1f(u.uAmp!, this.ampSmooth);
    gl.uniform1f(u.uAspect!, aspect);
    gl.uniform1f(u.uSize!, mode === 1 ? 3.5 : mode === 0 ? 6.2 : 4.6);
    gl.uniform1f(u.uDpr!, this.dpr);
    gl.uniform1f(u.uSpeed!, speed);
    gl.uniform1f(u.uSpread!, st === "thinking" ? 1.6 : 1);
    gl.uniform1f(u.uAlpha!, st === "ended" ? 0.35 : st === "muted" ? 0.55 : mode === 1 ? 0.55 : 0.9);
    gl.uniform1f(u.uWarm!, st === "speaking" ? 1 : st === "listening" ? 0.7 : 0.45);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.POINTS, 0, mode === 1 ? Math.min(this.drawCount, 900) : this.drawCount);
    this.sync();
  };

  dispose() {
    this.running = false;
    this.sync();
    this.io.disconnect();
    document.removeEventListener("visibilitychange", this.onVis);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
