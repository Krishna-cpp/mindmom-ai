"use client";
import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useSceneVisibility } from "./visibility";
import { useFrame } from "@react-three/fiber";
import { Boundary } from "./Boundary";
import { Glow } from "./Glow";
import { ParticleSculpture, useSculptureGeometry } from "./ParticleSculpture";
import { getQuality, hasWebGL, prefersReducedMotion } from "@/lib/webgl";
import type { OrbState } from "@/lib/orbParams";

const GLOW_BY_STATE: Record<OrbState, number> = { idle: 0.3, listening: 0.5, processing: 0.35, speaking: 0.6, muted: 0.1, ended: 0.06 };

function Scene({ stateRef, level, count }: { stateRef: { current: OrbState }; level: { current: number }; count: number }) {
  const geo = useSculptureGeometry(count);
  const glow = useRef(0.3);
  useFrame(() => {
    const mic = stateRef.current === "listening" ? level.current : 0;
    glow.current += (GLOW_BY_STATE[stateRef.current] + mic * 0.3 - glow.current) * 0.15;
  });
  return (<><Glow scale={3.3} opacityRef={glow} /><ParticleSculpture geometry={geo} stateRef={stateRef} size={0.05} level={level} /></>);
}

// Real Three.js particle orb. Falls back to the 2D canvas version only when WebGL is unavailable or fails.
export default function CompanionOrb({ state, level, fallback }: { state: OrbState; level: { current: number }; fallback: React.ReactNode }) {
  const ref = useRef<OrbState>(state); ref.current = state;
  const [wrap, visible] = useSceneVisibility();
  const [mode, setMode] = useState<"loading" | "webgl" | "fallback">("loading");
  const [q, setQ] = useState(() => ({ count: 6500, dpr: [1, 2] as [number, number], frozen: false }));
  useEffect(() => {
    if (prefersReducedMotion() || document.documentElement.classList.contains("mm-reduced-motion") || !hasWebGL()) { setMode("fallback"); return; }
    const qq = getQuality(); setQ({ count: qq.orb, dpr: qq.dpr, frozen: prefersReducedMotion() }); setMode("webgl");
  }, []);
  return (
    <div ref={wrap} aria-hidden style={{ width: "min(100%, 340px)", aspectRatio: "1" }}>
      {mode === "webgl" && (
        <Boundary fallback={fallback}>
          <Canvas flat dpr={q.dpr} frameloop={visible ? (q.frozen ? "demand" : "always") : "never"} camera={{ fov: 45, position: [0, 0, 4.6] }} gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}>
            <Scene stateRef={ref} count={q.count} level={level} />
          </Canvas>
        </Boundary>
      )}
      {mode !== "webgl" && fallback}
    </div>
  );
}
