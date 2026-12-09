"use client";
/**
 * <Scene>: the ONE shared WebGL canvas (docs/REDESIGN_PLAN.md §3). Lazy (`next/dynamic`, ssr:false).
 * - Desktop (≥ 1024px): mounts by itself ~2.5 s after load, at idle time (requestIdleCallback, timeout 4 s), or sooner
 *   on the first interaction.
 * - Smaller screens: only after the visitor's FIRST INTERACTION (scroll, tap, key): building the scene (shader compile
 *   + particle buffers) is a ~2.5 s main-thread task on a throttled phone, so it must never run during page load there.
 * A still frame of the real orb renders underneath and is the finished look until the canvas crossfades in (600 ms),
 * or when WebGL is skipped (reduced motion, no WebGL2, Save-Data, low-end).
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
    const idle = (cb: () => void, timeout: number) =>
      "requestIdleCallback" in window
        ? (window as Window & { requestIdleCallback: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback(cb, { timeout })
        : setTimeout(cb, 200);
    const start = (timeout: number) =>
      void import("./gl").then(({ shouldUseStill }) => {
        if (cancelled || shouldUseStill()) return;
        idle(() => !cancelled && setMount(true), timeout);
      });

    const EVENTS = ["pointerdown", "keydown", "touchstart", "wheel", "scroll"] as const;
    const onFirst = () => {
      EVENTS.forEach((e) => window.removeEventListener(e, onFirst));
      window.removeEventListener("load", onLoad);
      clearTimeout(delay);
      start(800);
    };
    let delay: ReturnType<typeof setTimeout> | undefined;
    const onLoad = () => {
      // keep the first paint light: wait ~2.5 s after load, then build the scene at idle time
      delay = setTimeout(() => {
        EVENTS.forEach((e) => window.removeEventListener(e, onFirst));
        start(4000);
      }, 2500);
    };
    if (window.matchMedia("(min-width: 1024px)").matches) {
      if (document.readyState === "complete") onLoad();
      else window.addEventListener("load", onLoad, { once: true });
    }
    EVENTS.forEach((e) => window.addEventListener(e, onFirst, { passive: true }));
    return () => {
      cancelled = true;
      clearTimeout(delay);
      window.removeEventListener("load", onLoad);
      EVENTS.forEach((e) => window.removeEventListener(e, onFirst));
    };
  }, [reduceMotion]);
  return (
    <div className={cn("relative", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <div className="absolute inset-0 transition-opacity duration-[600ms]" style={{ opacity: live && !reduceMotion ? 0 : 1 }}>{still}</div>
      {mount && !reduceMotion && <SceneCanvas {...rest} onReady={() => setLive(true)} />}
    </div>
  );
}
