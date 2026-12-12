import { rng } from "./three-utils";
// Three target shapes for one particle set: A = embrace (arm around a child), B = orb, C = blossom.
export function buildShapes(n: number) {
  const r = rng(7), a = new Float32Array(n * 3), b = new Float32Array(n * 3), c = new Float32Array(n * 3), seed = new Float32Array(n);
  const TAU = Math.PI * 2;
  for (let i = 0; i < n; i++) {
    seed[i] = r();
    // A: 62% arm (open torus arc), 38% child (small sphere cradled inside)
    let x: number, y: number, z: number;
    if (i < n * 0.62) {
      const th = r() * 1.65 * Math.PI - 0.8 * Math.PI, R = 1.55, rr = 0.4 * Math.sqrt(r()), ph = r() * TAU;
      const rad = R + rr * Math.cos(ph); x = rad * Math.cos(th); y = rad * Math.sin(th); z = rr * Math.sin(ph);
    } else {
      const u = r() * 2 - 1, t = r() * TAU, s = Math.sqrt(1 - u * u), rad = 0.68 * Math.cbrt(r());
      x = 0.15 + rad * s * Math.cos(t); y = -0.1 + rad * u; z = rad * s * Math.sin(t);
    }
    const cy = Math.cos(0.5), sy = Math.sin(0.5);
    a[i * 3] = x * cy + z * sy; a[i * 3 + 1] = y; a[i * 3 + 2] = -x * sy + z * cy;
    // B: soft shell
    { const u = r() * 2 - 1, t = r() * TAU, s = Math.sqrt(1 - u * u), rad = 1.35 * (0.86 + 0.14 * r());
      b[i * 3] = rad * s * Math.cos(t); b[i * 3 + 1] = rad * u; b[i * 3 + 2] = rad * s * Math.sin(t); }
    // C: eight-petal bloom tilted to face the viewer, bright dense heart
    if (i < n * 0.16) {
      const u = r() * 2 - 1, t = r() * TAU, s = Math.sqrt(1 - u * u), rad = 0.3 * Math.cbrt(r());
      c[i * 3] = rad * s * Math.cos(t); c[i * 3 + 1] = rad * u + 0.1; c[i * 3 + 2] = rad * s * Math.sin(t);
    } else {
      const th = r() * TAU, pr = 0.35 + 1.45 * Math.pow(Math.abs(Math.cos(th * 4)), 0.7), rr = pr * Math.sqrt(r());
      const px = rr * Math.cos(th), pz = rr * Math.sin(th), py = rr * rr * 0.5 - 0.35 + (r() - 0.5) * 0.08;
      const tilt = -0.95, ct = Math.cos(tilt), st = Math.sin(tilt);
      c[i * 3] = px; c[i * 3 + 1] = py * ct - pz * st; c[i * 3 + 2] = py * st + pz * ct;
    }
  }
  return { a, b, c, seed };
}
