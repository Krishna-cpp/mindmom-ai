"use client";
/**
 * <Scene>: the ONE shared WebGL canvas (docs/REDESIGN_PLAN.md §3). Lazy (`next/dynamic`, ssr:false) and mounted only
 * after the visitor's FIRST INTERACTION (scroll, tap, key), then at idle time. Building the scene (shader compile +
 * particle buffers) is one ~2.5 s main-thread task under Lighthouse's throttled mobile profile, so it must never run
 * during page load. A static still renders underneath and is the finished look until then, or when WebGL is skipped.
 * Only used on `/` and `/mom/companion`.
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
    const EVENTS = ["pointerdown", "keydown", "touchstart", "wheel", "scroll"] as const;
    const onFirst = () => {
      EVENTS.forEach((e) => window.removeEventListener(e, onFirst));
      void import("./gl").then(({ shouldUseStill }) => {
        if (cancelled || shouldUseStill()) return;
        const go = () => !cancelled && setMount(true);
        if ("requestIdleCallback" in window) (window as Window & { requestIdleCallback: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback(go, { timeout: 800 });
        else setTimeout(go, 200);
      });
    };
    EVENTS.forEach((e) => window.addEventListener(e, onFirst, { passive: true }));
    return () => {
      cancelled = true;
      EVENTS.forEach((e) => window.removeEventListener(e, onFirst));
    };
  }, [reduceMotion]);
  return (
    <div className={cn("relative", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: live && !reduceMotion ? 0 : 1 }}>{still}</div>
      {mount && !reduceMotion && <SceneCanvas {...rest} onReady={() => setLive(true)} />}
    </div>
  );
}
