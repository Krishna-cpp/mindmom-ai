/**
 * Static cinematic "stills": pure CSS/SVG, zero JS. They are the finished look when WebGL is off
 * (reduced motion, no WebGL2, Save-Data, low-end), and the base layer the particle canvas fades in over.
 */
import * as React from "react";
import { cn } from "../ui/cn";

/* Deterministic procedural shapes (same output on server and client). */
function rand(seed: number) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
}
/** Standing stones along the horizon: irregular blocky silhouettes, baseline y=100 in a 1440x100 box. */
const STONES = (() => {
  const r = rand(7);
  let d = "M0 100";
  let x = 0;
  while (x < 1440) {
    const w = 38 + r() * 70;
    const h = 26 + r() * 58 * (r() < 0.18 ? 1.5 : 1);
    const lean = (r() - 0.5) * 18;
    d += ` L${x.toFixed(0)} 100 L${(x + 4 + lean * 0.3).toFixed(0)} ${(100 - h * 0.8).toFixed(0)} L${(x + w * 0.3 + lean).toFixed(0)} ${(100 - h).toFixed(0)} L${(x + w * 0.75 + lean).toFixed(0)} ${(100 - h * (0.82 + r() * 0.18)).toFixed(0)} L${(x + w - 3).toFixed(0)} ${(100 - h * 0.55).toFixed(0)} L${(x + w).toFixed(0)} 100`;
    x += w + (r() < 0.35 ? 30 + r() * 120 : 2 + r() * 10);
  }
  return d + " L1440 100 Z";
})();
/** Grass fringe: thin tapering blades, baseline y=100 in a 1440x100 box. */
const GRASS = (() => {
  const r = rand(21);
  let d = "";
  for (let i = 0; i < 260; i++) {
    const x = (i / 260) * 1440 + r() * 8;
    const h = 30 + r() * 70;
    const bend = (r() - 0.5) * 26;
    d += `M${(x - 3).toFixed(1)} 100 Q${(x + bend * 0.4).toFixed(1)} ${(100 - h * 0.6).toFixed(1)} ${(x + bend).toFixed(1)} ${(100 - h).toFixed(1)} Q${(x + bend * 0.3 + 2).toFixed(1)} ${(100 - h * 0.55).toFixed(1)} ${(x + 3).toFixed(1)} 100Z`;
  }
  return d;
})();

/** Lavender world: periwinkle sky with pink cloud light, standing stones on a meadow horizon, a still lake that
 *  mirrors them, and a violet grass fringe in front. Pure SVG/CSS, zero JS at runtime. */
export function LavenderWorld({ className, variant = "dusk" }: { className?: string; variant?: "dusk" | "dawn" | "night" }) {
  const night = variant === "night";
  const sky = night
    ? "linear-gradient(180deg,#0d0814 0%,#1a1026 55%,#241633 100%)"
    : variant === "dawn"
      ? "linear-gradient(180deg,#b3a2e6 0%,#d4c0f0 26%,#efd2e8 36%,#f6eaf3 100%)"
      : "linear-gradient(180deg,#a596e3 0%,#b8a8ec 20%,#d2bcf0 34%,#dcc4ef 37%,#d6c2ec 100%)";
  const stone = night ? "#140c1f" : variant === "dawn" ? "#9b88c2" : "#7a6a9c";
  const meadow = night ? "#1d1129" : variant === "dawn" ? "#a57bd8" : "#7d45c4";
  const lake = night
    ? "linear-gradient(180deg,#1a1026,#0d0814)"
    : variant === "dawn"
      ? "linear-gradient(180deg,#e6d6f4 0%,#d2bdee 55%,#c2a9e6 100%)"
      : "linear-gradient(180deg,#c8b6ef 0%,#b09ee0 50%,#9c86d4 100%)";
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} style={{ background: sky }}>
      {!night && (
        <>
          {/* cloud light: radial gradients, not filter blur (blur was the biggest paint cost on every page) */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 30% 22% at 18% 16%, #e7b6e380, transparent 70%), radial-gradient(ellipse 26% 20% at 52% 6%, #f0c6ea70, transparent 70%), radial-gradient(ellipse 30% 20% at 86% 24%, #e9bde670, transparent 70%)",
            }}
          />
        </>
      )}
      {/* horizon: stones on a meadow band */}
      <svg className="absolute inset-x-0 top-[27%] h-[9%] w-full" viewBox="0 0 1440 100" preserveAspectRatio="none">
        <path d={STONES} fill={stone} opacity={night ? 1 : 0.92} />
      </svg>
      <div className="absolute inset-x-0 top-[35.6%] h-[2.2%]" style={{ background: `linear-gradient(180deg, ${meadow} 0%, color-mix(in srgb, ${meadow} 55%, #c8b6ef) 100%)`, opacity: night ? 1 : 0.85 }} />
      {/* lake with the stones mirrored, softened */}
      <div className="absolute inset-x-0 bottom-0 top-[37.8%]" style={{ background: lake }}>
        <svg className="absolute inset-x-0 top-0 h-[14%] w-full scale-y-[-1] opacity-30" viewBox="0 0 1440 100" preserveAspectRatio="none">
          <path d={STONES} fill={stone} />
        </svg>
        <div className="absolute inset-x-0 top-0 h-px bg-white/30" />
      </div>
      {/* grass fringe */}
      <svg className="absolute inset-x-0 bottom-0 h-[13%] w-full" viewBox="0 0 1440 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`mm-grass-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={night ? "#2a1640" : "#9a52e6"} />
            <stop offset="1" stopColor={night ? "#0d0814" : "#4d1d86"} />
          </linearGradient>
        </defs>
        <path d={GRASS} fill={`url(#mm-grass-${variant})`} />
      </svg>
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
      <div className="absolute inset-[10%] rounded-full" style={{ background: "radial-gradient(circle, #e8bcd566 0%, transparent 65%)" }} />
      {dots}
    </div>
  );
}

/** Static companion orb: a dark sphere wrapped in violet → amber light ribbons with a warm rim glow. */
export function OrbStill({ className, state = "idle" }: { className?: string; state?: string }) {
  const ring = "conic-gradient(from 0deg, #6a4cff, #c04ae8, #ff7a59, #ffb35c, #c04ae8, #6a4cff, #8a5cff, #ff8a4c, #6a4cff)";
  return (
    <div aria-hidden className={cn("pointer-events-none relative aspect-square", className)} data-state={state}>
      <div className="absolute inset-[2%] rounded-full opacity-80" style={{ background: "radial-gradient(circle, transparent 50%, #ff7a5944 58%, #c04ae844 66%, transparent 76%)" }} />
      <div className="absolute inset-[10%] rounded-full" style={{ background: "radial-gradient(circle at 50% 45%, #1d1240 0%, #0e0820 70%)" }} />
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="absolute inset-[10%] rounded-full"
          style={{
            background: ring,
            WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
            transform: `rotateX(${[0, 64, 58, 72, 40][i]}deg) rotateY(${[0, 20, -35, 50, -60][i]}deg) rotateZ(${i * 47}deg)`,
            opacity: i === 0 ? 0.95 : 0.7,
          }}
        />
      ))}
    </div>
  );
}
