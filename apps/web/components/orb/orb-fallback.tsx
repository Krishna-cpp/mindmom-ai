/** OrbFallback: same static soft circle as <Orb> (kept for API compatibility). */
import * as React from "react";
import { cn } from "../ui/cn";

export function OrbFallback({ size = "100%", className }: { size?: number | string; mood?: string; amplitude?: number; still?: boolean; className?: string }) {
  const dim = typeof size === "number" ? `${size}px` : size;
  return <div aria-hidden className={cn("mm-soft-circle aspect-square rounded-full", className)} style={{ width: dim, maxWidth: "100%" }} />;
}
export default OrbFallback;
