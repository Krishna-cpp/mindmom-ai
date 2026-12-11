"use client";
import { useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Boundary } from "./Boundary";
import { Grass, Lavender, Lights, Motes, Rocks, Sky, Terrain, Water } from "./world/World";
import { getQuality, hasWebGL, prefersReducedMotion, type Quality } from "@/lib/webgl";
import { useSceneVisibility } from "./visibility";

function Drift({ frozen }: { frozen: boolean }) {
  const { camera } = useThree();
  useFrame((s) => { const t = frozen ? 0 : s.clock.elapsedTime; camera.position.set(Math.sin(t * 0.05) * 1.5, 1.8 + Math.sin(t * 0.07) * 0.15, 7.5); camera.lookAt(0, 3.2, -13); });
  return null;
}
// Lightweight living backdrop for the Mother dashboard. Skipped on low-power devices, reduced motion or without WebGL.
export default function MotherAtmosphere() {
  const [q, setQ] = useState<Quality | null>(null); const [ref, visible] = useSceneVisibility();
  useEffect(() => { if (!prefersReducedMotion() && !document.documentElement.classList.contains("mm-reduced-motion") && hasWebGL()) { const qq = getQuality(); if (!qq.low) setQ(qq); } }, []);
  if (!q) return null;
  const frozen = false;
  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0">
      <Boundary fallback={null}>
        <Canvas flat dpr={[1, 1.25]} frameloop={frozen ? "demand" : visible ? "always" : "never"} camera={{ fov: 50, near: 0.1, far: 400, position: [0, 1.8, 7.5] }} gl={{ antialias: false }}>
          <Lights /><Sky frozen={frozen} /><Terrain /><Water frozen={frozen} /><Rocks mirror={false} /><Grass n={1800} frozen={frozen} /><Lavender n={80} frozen={frozen} /><Motes n={300} frozen={frozen} /><Drift frozen={frozen} />
        </Canvas>
      </Boundary>
      <div className="absolute inset-0 bg-[#21152f]/65" />
    </div>
  );
}
