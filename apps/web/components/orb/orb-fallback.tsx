import * as React from "react";
import { cn } from "../ui/cn";
import type { OrbMood } from "./types";

/**
 * OrbFallback — CSS-only Breathing Orb (layered radial gradients + morphing blob).
 * Used for reduced motion (static), no WebGL, Save-Data / low-power, SSR, and small sizes (lists, empty states).
 * Server-safe (no hooks). `still` disables all animation.
 */
export function OrbFallback({
  size = "100%",
  mood = "calm",
  amplitude = 0,
  still,
  className,
  label,
}: {
  size?: number | string;
  mood?: OrbMood;
  amplitude?: number;
  still?: boolean;
  className?: string;
  label?: string;
}) {
  const dim = typeof size === "number" ? `${size}px` : size;
  const success = mood === "success";
  const speed = mood === "loading" ? "7s" : mood === "listening" ? "10s" : "16s";
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative isolate aspect-square", className)}
      style={{ width: dim, height: typeof size === "number" ? dim : undefined }}
    >
      {/* halo */}
      <div
        className={cn("absolute inset-[-12%] rounded-full opacity-60 blur-2xl", !still && "animate-breathe")}
        style={{
          background: `radial-gradient(circle at 50% 50%, ${success ? "var(--mm-orb-4)" : "var(--mm-orb-1)"} 0%, transparent 62%)`,
        }}
      />
      <div
        className={cn("absolute inset-0", !still && "animate-breathe")}
        style={{ transform: `scale(${1 + amplitude * 0.12})`, transition: "transform 120ms linear" }}
      >
        <div
          className={cn("absolute inset-[4%] overflow-hidden", !still && "animate-blob")}
          style={{
            borderRadius: "48% 52% 51% 49% / 50% 47% 53% 50%",
            animationDuration: speed,
            background: success
              ? "radial-gradient(120% 90% at 30% 20%, var(--mm-orb-glow) 0%, var(--mm-orb-4) 38%, var(--mm-orb-1) 72%, var(--mm-orb-2) 100%)"
              : "radial-gradient(120% 95% at 30% 18%, var(--mm-orb-glow) 0%, var(--mm-orb-1) 30%, var(--mm-orb-2) 70%, color-mix(in oklab, var(--mm-orb-2) 70%, var(--mm-orb-3)) 100%)",
            boxShadow:
              "inset -14px -22px 40px color-mix(in oklab, var(--mm-orb-3) 55%, transparent), inset 10px 14px 30px color-mix(in oklab, var(--mm-orb-glow) 70%, transparent)",
          }}
        >
          <div
            className={cn("absolute inset-[-20%] mix-blend-soft-light", !still && "[animation:mm-spin_22s_linear_infinite]")}
            style={{
              background:
                "conic-gradient(from 90deg at 60% 60%, transparent 0deg, var(--mm-orb-3) 90deg, transparent 180deg, var(--mm-orb-glow) 270deg, transparent 360deg)",
              opacity: 0.35,
            }}
          />
        </div>
      </div>
    </div>
  );
}
