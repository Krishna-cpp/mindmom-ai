"use client";
import * as React from "react";
import { ParticleScene, type OrbState, type SceneMode } from "./gl";

export default function SceneCanvas({ mode, bloom, orbState, getAmplitude, onReady }: { mode: SceneMode; bloom?: number; orbState?: OrbState; getAmplitude?: () => number; onReady?: () => void }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const scene = React.useRef<ParticleScene | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    if (!ref.current) return;
    try {
      scene.current = new ParticleScene(ref.current, { mode, bloom, orbState, getAmplitude });
      scene.current.start();
      setReady(true);
      onReady?.();
    } catch (e) {
      console.warn("[scene] WebGL unavailable, using still:", e instanceof Error ? e.message : e);
      scene.current = null; // stay on the still
    }
    return () => scene.current?.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    scene.current?.update({ mode, bloom, orbState, getAmplitude });
  }, [mode, bloom, orbState, getAmplitude]);

  return <canvas ref={ref} className="absolute inset-0 size-full transition-opacity duration-[600ms]" style={{ opacity: ready ? 1 : 0 }} />;
}
