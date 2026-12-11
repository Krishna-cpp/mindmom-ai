"use client";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Boundary } from "./Boundary";
import { Glow } from "./Glow";
import { ParticleSculpture, useSculptureGeometry } from "./ParticleSculpture";
import { Flowers, Grass, Lavender, Lights, Motes, Rocks, Sky, Terrain, Water } from "./world/World";
import type { Quality } from "@/lib/webgl";
import { smooth, WATER_Y } from "@/lib/three-utils";
import { useSceneQuality, useSceneVisibility } from "./visibility";
import type { OrbState } from "@/lib/orbParams";

// Camera keyframes: K[i] is where the camera is when ScrollCraft act i finishes (t = i).
const POS: [number, number, number][] = [[0, 1.7, 9.5], [0, 1.6, 4], [-1, 2.6, 2.5], [0, 3.2, 1], [6, 4.2, 4], [0, 1, 10]];
const LOOK: [number, number, number][] = [[0, 0.8, -13], [0, 1.4, -13], [-3.4, 3, -13], [-3.4, 3, -13], [0, 3, -13], [0, 1.2, -9]];
const DEEP: [string, string, string] = ["#7A2FD6", "#A66AF0", "#F08CD2"];
const SCULPT_Y = 3.4, SCULPT_Z = -13, SCULPT_S = 2.6;

function morphOf(t: number) { // 0 embrace -> 1 orb -> 2 blossom
  if (t < 1) return 0; if (t < 2) return smooth(t - 1); if (t < 4) return 1; return 1 + smooth(t - 4);
}

// Reads the progress (--sc-p) that the ScrollCraft engine publishes on every act element.
function Director({ morph, bloom, frozen }: { morph: { current: number }; bloom: { current: number }; frozen: boolean }) {
  const { camera, size } = useThree();
  const curves = useMemo(() => ({ pos: new THREE.CatmullRomCurve3(POS.map((v) => new THREE.Vector3(...v)), false, "centripetal"), look: new THREE.CatmullRomCurve3(LOOK.map((v) => new THREE.Vector3(...v)), false, "centripetal") }), []);
  const acts = useRef<HTMLElement[]>([]); const frame = useRef(0); const tS = useRef(0);
  const ptr = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || frozen) return;
    const mv = (e: PointerEvent) => { ptr.current.tx = (e.clientX / window.innerWidth - 0.5) * 2; ptr.current.ty = (e.clientY / window.innerHeight - 0.5) * 2; };
    window.addEventListener("pointermove", mv); return () => window.removeEventListener("pointermove", mv);
  }, [frozen]);
  const v1 = useMemo(() => new THREE.Vector3(), []), v2 = useMemo(() => new THREE.Vector3(), []);
  const offset = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    if (frame.current++ % 90 === 0) acts.current = Array.from(document.querySelectorAll<HTMLElement>("[data-sc-act]"));
    let t = 0, ok = false;
    for (const el of acts.current) { const v = parseFloat(el.style.getPropertyValue("--sc-p")); if (!Number.isNaN(v)) { ok = true; t += Math.min(1, Math.max(0, v)); } }
    const n = Math.max(1, acts.current.length);
    if (!ok) { const max = document.documentElement.scrollHeight - window.innerHeight; t = max > 0 ? (window.scrollY / max) * n : 0; } // fallback if the engine did not load
    const target = (t / n) * 5;
    tS.current += (target - tS.current) * (frozen ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 5));
    const u = Math.min(1, Math.max(0, tS.current / 5));
    morph.current = morphOf(tS.current); bloom.current = smooth((tS.current - 3.8) / 1.1);
    curves.pos.getPoint(u, v1); curves.look.getPoint(u, v2);
    const p = ptr.current; p.x += (p.tx - p.x) * 0.05; p.y += (p.ty - p.y) * 0.05;
    const aspect = size.width / size.height;
    v2.x *= Math.min(1, Math.max(0, (aspect - 1.1) / 0.5)); // on wide screens the orb sits right of the copy; centred on phones
    if (aspect < 1) { const extra = Math.min(10, (1 / aspect - 1) * 6); v1.add(offset.copy(v1).sub(v2).normalize().multiplyScalar(extra)); } // keep the sculpture framed on portrait phones
    camera.position.set(v1.x + p.x * 0.5, v1.y - p.y * 0.25, v1.z); camera.lookAt(v2);
  });
  return null;
}
function PerfGuard({ floor }: { floor: number }) {
  const { setDpr, viewport } = useThree();
  const sample = useRef({ frames: 0, seconds: 0 });
  useFrame((_, seconds) => {
    if (seconds > 0.25) return;
    const current = sample.current;
    current.frames++;
    current.seconds += seconds;
    if (current.frames < 36) return;
    if (current.seconds / current.frames > 0.028 && viewport.dpr > floor) {
      setDpr(Math.max(floor, viewport.dpr - 0.2));
    }
    current.frames = 0;
    current.seconds = 0;
  });
  return null;
}

function World({ q, frozen }: { q: Quality; frozen: boolean }) {
  const stateRef = useRef<OrbState>("idle"); const morph = useRef(0); const bloom = useRef(0); const glow = useRef(0.45);
  const geo = useSculptureGeometry(q.sculpt);
  useFrame(() => { glow.current = 0.16 + 0.08 * Math.min(1, morph.current); if (grp.current) grp.current.scale.setScalar(SCULPT_S * (1 + Math.max(0, morph.current - 1) * 0.45)); });
  const size = 0.055 * SCULPT_S; const grp = useRef<THREE.Group>(null);
  return (
    <>
      <Lights /><Sky frozen={frozen} /><Terrain /><Water frozen={frozen} /><Rocks mirror={!q.low} />
      <Grass n={q.grass} frozen={frozen} /><Lavender n={q.lavender} frozen={frozen} /><Flowers n={q.flowers} bloomRef={bloom} frozen={frozen} /><Motes n={q.motes} frozen={frozen} />
      <group ref={grp} position={[0, SCULPT_Y, SCULPT_Z]} scale={SCULPT_S}><Glow scale={5.4} opacityRef={glow} /><ParticleSculpture geometry={geo} stateRef={stateRef} morphRef={morph} size={size} alpha={0.95} additive={false} colors={DEEP} frozen={frozen} /></group>
      {!q.low && <group position={[0, 2 * WATER_Y - SCULPT_Y, SCULPT_Z]} scale={[SCULPT_S, -SCULPT_S, SCULPT_S]}><ParticleSculpture geometry={geo} stateRef={stateRef} morphRef={morph} size={size} alpha={0.3} additive={false} colors={DEEP} frozen={frozen} /></group>}
      <Director morph={morph} bloom={bloom} frozen={frozen} /><PerfGuard floor={q.dpr[0]} />
    </>
  );
}
const Fallback = () => (<div aria-hidden className="team-lake-still" />);

// One fixed WebGL world behind the whole landing page. The ScrollCraft acts above it drive its camera.
export default function LandingWorld() {
  const [wrap, visible] = useSceneVisibility("[data-team-lake]");
  const q = useSceneQuality();
  if (!q) return <Fallback />;
  return (
    <div aria-hidden ref={wrap} className="pointer-events-none fixed inset-0 z-0">
      <Boundary fallback={<Fallback />}>
        <Canvas flat dpr={q.dpr} camera={{ fov: 50, near: 0.1, far: 400, position: POS[0] }} gl={{ antialias: !q.low, powerPreference: "high-performance" }} frameloop={visible ? "always" : "never"}>
          <World q={q} frozen={false} />
        </Canvas>
      </Boundary>
    </div>
  );
}
