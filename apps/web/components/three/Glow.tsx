"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
// Soft additive halo behind a sculpture. Stands in for a bloom pass (no postprocessing cost on phones).
export function Glow({ color = "#E8BCD5", scale = 8, opacity = 0.5, opacityRef }: { color?: string; scale?: number; opacity?: number; opacityRef?: { current: number } }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  const ref = useRef<THREE.Sprite>(null);
  useFrame((st) => { if (ref.current) (ref.current.material as THREE.SpriteMaterial).opacity = (opacityRef ? opacityRef.current : opacity) * (0.9 + 0.1 * Math.sin(st.clock.elapsedTime * 1.2)); });
  return <sprite ref={ref} scale={[scale, scale, 1]}><spriteMaterial map={tex} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={opacity} /></sprite>;
}
