"use client";

import { useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import * as React from "react";
import { cn } from "../ui/cn";
import { OrbFallback } from "./orb-fallback";
import type { OrbProps } from "./types";

const OrbCanvas = dynamic(() => import("./orb-canvas"), { ssr: false, loading: () => null });

type Capability = { webgl: boolean; lowPower: boolean };

function detect(): Capability {
  if (typeof window === "undefined") return { webgl: false, lowPower: true };
  let webgl = false;
  try {
    const c = document.createElement("canvas");
    webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webgl = false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const saveData = !!nav.connection?.saveData;
  const lowPower = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || saveData;
  return { webgl: webgl && !saveData, lowPower };
}

let cached: Capability | null = null;

/**
 * <Orb /> — the Breathing Orb. Signature element of MindMom.
 *
 * - WebGL (R3F) noise-displaced sphere, palette from the nearest theme's --mm-orb-* tokens.
 * - Lazy-loaded (no SSR); shows <OrbFallback/> (CSS) first, then cross-fades to WebGL.
 * - Falls back permanently to CSS for prefers-reduced-motion (static), no WebGL, Save-Data.
 * - Pauses rendering when offscreen or the tab is hidden; dpr clamped; lower poly on low-power devices.
 *
 *   <Orb size={320} mood="listening" getAmplitude={() => micLevelRef.current} />
 *   <div className="size-[60vmin]"><Orb /></div>
 */
export function Orb({ amplitude = 0, getAmplitude, mood = "calm", size = "100%", className, forceFallback, label }: OrbProps) {
  const reduceRaw = useReducedMotion();
  const [cap, setCap] = React.useState<Capability | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    if (!cached) cached = detect();
    setCap(cached);
  }, []);
  // only trust reduced-motion after mount (server has no media query) to avoid hydration mismatch
  const reduce = cap ? !!reduceRaw : false;

  const dim = typeof size === "number" ? `${size}px` : size;
  const useGL = !!cap?.webgl && !reduce && !forceFallback;

  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative aspect-square", className)}
      style={{ width: dim, height: typeof size === "number" ? dim : undefined }}
    >
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{ opacity: useGL && ready ? 0 : 1 }}
      >
        <OrbFallback mood={mood} amplitude={amplitude} still={!!reduce} />
      </div>
      {useGL && (
        <div className="absolute inset-[-10%] transition-opacity duration-700" style={{ opacity: ready ? 1 : 0 }}>
          <OrbCanvas mood={mood} amplitude={amplitude} getAmplitude={getAmplitude} lowPower={!!cap?.lowPower} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}

export { OrbFallback };
export type { OrbMood, OrbProps } from "./types";
