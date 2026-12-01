import * as React from "react";
import { cn } from "../ui/cn";

const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.16  0 0 0 0 0.1  0 0 0 0 0.18  0 0 0 1.1 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
)}")`;

/**
 * NoiseOverlay — tasteful film grain over a page or section. Pointer-transparent, static (no animation
 * cost). Opacity/blend come from --mm-grain-opacity / --mm-grain-blend, so it adapts per theme.
 * `fixed` (default) covers the viewport; `absolute` covers the nearest positioned parent.
 */
export function NoiseOverlay({
  position = "fixed",
  opacity,
  className,
}: {
  position?: "fixed" | "absolute";
  opacity?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(position, "pointer-events-none inset-0 z-[60]", className)}
      style={{
        backgroundImage: GRAIN,
        backgroundSize: "220px 220px",
        opacity: opacity ?? "var(--mm-grain-opacity)",
        mixBlendMode: "var(--mm-grain-blend)" as React.CSSProperties["mixBlendMode"],
      }}
    />
  );
}
