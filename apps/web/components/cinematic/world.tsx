/**
 * Static cinematic "stills": pure CSS/SVG, zero JS. They are the finished look when WebGL is off
 * (reduced motion, no WebGL2, Save-Data, low-end), and the base layer the particle canvas fades in over.
 */
import * as React from "react";
import { cn } from "../ui/cn";

/** Lavender world: hazy sky, soft cloud light, dusky horizon, still water with reflection. */
export function LavenderWorld({ className, variant = "dusk" }: { className?: string; variant?: "dusk" | "dawn" | "night" }) {
  const sky =
    variant === "night"
      ? "linear-gradient(180deg,#120b1c 0%,#21152f 55%,#2a1d3d 100%)"
      : variant === "dawn"
        ? "linear-gradient(180deg,#b7a3dd 0%,#dcc8ee 45%,#f1d3e3 75%,#f8f4fa 100%)"
        : "linear-gradient(180deg,var(--mm-sky-top) 0%,var(--mm-sky-mid) 48%,var(--mm-sky-low) 78%,#d6c2ec 100%)";
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} style={{ background: sky }}>
      {variant !== "night" && (
        <>
          <div className="absolute -left-[10%] top-[8%] h-[38%] w-[55%] rounded-full bg-[#e8bcd5] opacity-40 blur-[80px]" />
          <div className="absolute right-[-8%] top-[18%] h-[30%] w-[45%] rounded-full bg-[#f3d6e6] opacity-35 blur-[90px]" />
        </>
      )}
      {/* horizon silhouette */}
      <svg className="absolute inset-x-0 bottom-[22%] h-[18%] w-full" viewBox="0 0 1440 160" preserveAspectRatio="none">
        <path d="M0 92 C 160 58, 270 80, 390 64 S 630 38, 770 62 S 1010 42, 1150 64 S 1350 50, 1440 58 L1440 160 L0 160 Z" fill={variant === "night" ? "#1b1328" : "var(--mm-horizon)"} opacity={0.35} />
        <path
          d="M0 112 C 120 74, 210 98, 320 84 S 500 62, 620 86 S 820 54, 940 80 S 1130 64, 1250 88 S 1390 72, 1440 78 L1440 160 L0 160 Z"
          fill={variant === "night" ? "#0c0713" : "var(--mm-horizon)"}
          opacity={variant === "dawn" ? 0.55 : 0.85}
        />
      </svg>
      {/* water with mirrored horizon */}
      <div
        className="absolute inset-x-0 bottom-0 h-[23%]"
        style={{
          background:
            variant === "night"
              ? "linear-gradient(180deg,#1b1328,#120b1c)"
              : "linear-gradient(180deg,color-mix(in srgb,var(--mm-water) 85%,white) 0%,var(--mm-water) 60%,#6d5a9e 100%)",
        }}
      >
        <svg className="absolute inset-x-0 top-0 h-[60%] w-full scale-y-[-1] opacity-30" viewBox="0 0 1440 160" preserveAspectRatio="none">
          <path d="M0 112 C 120 74, 210 98, 320 84 S 500 62, 620 86 S 820 54, 940 80 S 1130 64, 1250 88 S 1390 72, 1440 78 L1440 160 L0 160 Z" fill="var(--mm-horizon)" />
        </svg>
      </div>
    </div>
  );
}

/** Static particle bloom: CSS dots arranged as a 5-petal flower (sculpture fallback). */
export function BloomStill({ className }: { className?: string }) {
  const dots: React.ReactElement[] = [];
  for (let i = 0; i < 140; i++) {
    const th = (i / 140) * Math.PI * 2;
    const r = 18 + 30 * Math.pow(Math.abs(Math.cos(2.5 * th)), 0.6) * (0.6 + 0.4 * ((i * 37) % 10) / 10);
    const x = 50 + Math.cos(th) * r;
    const y = 50 + Math.sin(th) * r * 0.62;
    const s = 2 + ((i * 13) % 5);
    dots.push(
      <span
        key={i}
        className="absolute rounded-full"
        style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, background: i % 3 ? "#aa96d5" : i % 5 ? "#e8bcd5" : "#ffffff", opacity: 0.55 + ((i * 7) % 5) / 12 }}
      />,
    );
  }
  return (
    <div aria-hidden className={cn("pointer-events-none relative aspect-square", className)}>
      <div className="absolute inset-[22%] rounded-full bg-[#e8bcd5] opacity-40 blur-[50px]" />
      {dots}
    </div>
  );
}

/** Static companion orb: layered violet rings + a warm amber highlight. */
export function OrbStill({ className, state = "idle" }: { className?: string; state?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none relative aspect-square rounded-full", className)} data-state={state}>
      <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle at 50% 50%, #35214d 0%, #21152f 62%, transparent 70%)" }} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="absolute inset-[8%] rounded-full border"
          style={{
            borderColor: i === 4 ? "#f2a65a99" : "#aa96d566",
            transform: `rotateX(${62 + i * 4}deg) rotateZ(${i * 31}deg)`,
            borderWidth: i === 4 ? 2 : 1,
          }}
        />
      ))}
      <div className="absolute inset-[30%] rounded-full bg-[#aa96d5] opacity-25 blur-[24px]" />
    </div>
  );
}
