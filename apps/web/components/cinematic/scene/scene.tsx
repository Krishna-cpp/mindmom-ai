"use client";
/**
 * <Scene>: the ONE shared WebGL canvas (docs/REDESIGN_PLAN.md §3). Lazy (`next/dynamic`, ssr:false) and mounted
 * after first paint during idle time, so LCP is always text/CSS. A static still renders underneath and is the
 * finished look when WebGL is skipped. Only used on `/`, `/mom` and `/mom/companion`.
 */
import dynamic from "next/dynamic";
import * as React from "react";
import { useReducedMotion } from "@/components/motion/lite";
import type { OrbState, SceneMode } from "./gl";
import { cn } from "../../ui/cn";

export interface SceneProps {
  mode: SceneMode;
  bloom?: number;
  orbState?: OrbState;
  getAmplitude?: () => number;
  /** The static still shown under the canvas (and instead of it on reduced motion / low-end). */
  still: React.ReactNode;
  className?: string;
  label?: string;
}

const SceneCanvas = dynamic(() => import("./scene-canvas"), { ssr: false, loading: () => null });

export function Scene({ still, className, label, ...rest }: SceneProps) {
  const reduceMotion = useReducedMotion();
  const [mount, setMount] = React.useState(false);
  const [live, setLive] = React.useState(false); // canvas is rendering → fade the still out (no double image)
  React.useEffect(() => {
    if (reduceMotion) {
      setMount(false);
      setLive(false);
      return;
    }
    let cancelled = false;
    void import("./gl").then(({ shouldUseStill }) => {
      if (cancelled || shouldUseStill()) return;
      const go = () => !cancelled && setMount(true);
      if ("requestIdleCallback" in window) (window as Window & { requestIdleCallback: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback(go, { timeout: 1500 });
      else setTimeout(go, 600);
    });
    return () => {
      cancelled = true;
    };
  }, [reduceMotion]);
  return (
    <div className={cn("relative", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: live && !reduceMotion ? 0 : 1 }}>{still}</div>
      {mount && !reduceMotion && <SceneCanvas {...rest} onReady={() => setLive(true)} />}
    </div>
  );
}
