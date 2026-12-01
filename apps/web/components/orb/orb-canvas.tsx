"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import * as React from "react";
import * as THREE from "three";
import { fragmentShader, vertexShader } from "./shaders";
import { MOODS, type OrbMood } from "./types";

function readPalette(el: HTMLElement | null) {
  const cs = el ? getComputedStyle(el) : null;
  const get = (name: string, fallback: string) => (cs?.getPropertyValue(name).trim() || fallback).slice(0, 7);
  return {
    c1: new THREE.Color(get("--mm-orb-1", "#f2b59b")),
    c2: new THREE.Color(get("--mm-orb-2", "#d9785a")),
    c3: new THREE.Color(get("--mm-orb-3", "#b9a7c9")),
    c4: new THREE.Color(get("--mm-orb-4", "#a9bfa2")),
    glow: new THREE.Color(get("--mm-orb-glow", "#fff1e6")),
  };
}

function Blob({
  mood,
  amplitudeRef,
  getAmplitude,
  detail,
  palette,
}: {
  mood: OrbMood;
  amplitudeRef: React.RefObject<number>;
  getAmplitude?: () => number;
  detail: number;
  palette: ReturnType<typeof readPalette>;
}) {
  const mesh = React.useRef<THREE.Mesh>(null);
  const smoothAmp = React.useRef(0);
  const uniforms = React.useMemo(
    () => ({
      uTime: { value: Math.random() * 100 },
      uAmp: { value: 0 },
      uCalm: { value: MOODS.calm.calm },
      uSpeed: { value: MOODS.calm.speed },
      uFreq: { value: MOODS.calm.freq },
      uSuccess: { value: 0 },
      uC1: { value: palette.c1 },
      uC2: { value: palette.c2 },
      uC3: { value: palette.c3 },
      uC4: { value: palette.c4 },
      uGlow: { value: palette.glow },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  React.useEffect(() => {
    uniforms.uC1.value = palette.c1;
    uniforms.uC2.value = palette.c2;
    uniforms.uC3.value = palette.c3;
    uniforms.uC4.value = palette.c4;
    uniforms.uGlow.value = palette.glow;
  }, [palette, uniforms]);

  useFrame((state, delta) => {
    const m = MOODS[mood];
    const k = 1 - Math.pow(0.02, delta); // frame-rate independent lerp
    const raw = Math.max(0, Math.min(1, getAmplitude ? getAmplitude() : amplitudeRef.current ?? 0));
    // fast attack, slower release — feels like it's listening
    smoothAmp.current += (raw - smoothAmp.current) * (raw > smoothAmp.current ? 0.35 : 0.08);
    uniforms.uTime.value += delta;
    uniforms.uAmp.value = smoothAmp.current;
    uniforms.uCalm.value += (m.calm - uniforms.uCalm.value) * k;
    uniforms.uSpeed.value += (m.speed - uniforms.uSpeed.value) * k;
    uniforms.uFreq.value += (m.freq - uniforms.uFreq.value) * k;
    uniforms.uSuccess.value += (m.success - uniforms.uSuccess.value) * k;
    if (mesh.current) {
      const t = state.clock.elapsedTime;
      // 10s breath: ~4s in, ~6s out (sine-eased), matches --mm-dur-breath
      const phase = (t % 10) / 10;
      const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * x);
      const inhale = phase < 0.4 ? ease(phase / 0.4) : 1 - ease((phase - 0.4) / 0.6);
      const breath = (inhale * 2 - 1) * m.breath;
      const s = 1 + breath + smoothAmp.current * 0.12;
      mesh.current.scale.setScalar(s);
      mesh.current.rotation.y = t * 0.08;
      mesh.current.rotation.z = Math.sin(t * 0.1) * 0.15;
    }
  });

  return (
    <mesh ref={mesh}>
      <icosahedronGeometry args={[1, detail]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}

/** The WebGL canvas. Loaded lazily by <Orb /> — don't import directly. */
export default function OrbCanvas({
  mood,
  amplitude,
  getAmplitude,
  lowPower,
  onReady,
}: {
  mood: OrbMood;
  amplitude: number;
  getAmplitude?: () => number;
  lowPower: boolean;
  onReady?: () => void;
}) {
  const wrap = React.useRef<HTMLDivElement>(null);
  const amplitudeRef = React.useRef(amplitude);
  amplitudeRef.current = amplitude;
  const [visible, setVisible] = React.useState(true);
  const [palette, setPalette] = React.useState(() => readPalette(null));

  React.useEffect(() => {
    setPalette(readPalette(wrap.current));
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    const onVis = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={lowPower ? [1, 1.25] : [1, 1.75]}
        gl={{ antialias: !lowPower, alpha: true, powerPreference: "low-power" }}
        camera={{ position: [0, 0, 3.9], fov: 40 }}
        style={{ background: "transparent" }}
        onCreated={() => requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()))}
      >
        <Blob
          mood={mood}
          amplitudeRef={amplitudeRef}
          getAmplitude={getAmplitude}
          detail={lowPower ? 24 : 56}
          palette={palette}
        />
      </Canvas>
    </div>
  );
}
