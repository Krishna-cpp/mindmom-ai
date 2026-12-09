"use client";
/**
 * Orb: a static, CSS-only soft circle (the WebGL version was removed in the redesign for speed).
 * Props are kept for API compatibility. `amplitude`/`getAmplitude` gently scale the circle only while
 * the user is actively recording (a user-driven action); otherwise nothing animates.
 */
import * as React from "react";
import { useReducedMotion } from "@/components/motion/lite";
import type { OrbProps } from "./types";
import { cn } from "../ui/cn";

export function Orb({ amplitude, getAmplitude, size = "100%", className, label }: OrbProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  React.useEffect(() => {
    if (!getAmplitude) return;
    if (reduce) {
      if (ref.current) ref.current.style.transform = "";
      return;
    }
    let raf = 0;
    const tick = () => {
      const a = Math.max(0, Math.min(1, getAmplitude()));
      if (ref.current) ref.current.style.transform = `scale(${1 + a * 0.08})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [getAmplitude, reduce]);
  const dim = typeof size === "number" ? `${size}px` : size;
  return (
    <div
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("mm-soft-circle aspect-square rounded-full transition-transform duration-150", className)}
      style={{ width: dim, maxWidth: "100%", transform: amplitude ? `scale(${1 + amplitude * 0.08})` : undefined }}
    />
  );
}

export default Orb;
export { OrbFallback } from "./orb-fallback";
export type { OrbProps, OrbMood } from "./types";
