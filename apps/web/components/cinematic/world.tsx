/**
 * Static companion orb still: a captured frame of the REAL WebGL ribbon orb (idle, transparent background), made by
 * e2e/orb-still.ts → public/images/orb-still-{480,1200}.{avif,webp}. It sits under the live canvas, so the page looks
 * the same before WebGL loads (and stays the look with reduced motion / no WebGL); the canvas crossfades in over it.
 */
import { cn } from "../ui/cn";

const set = (ext: "avif" | "webp") => `/images/orb-still-480.${ext} 480w, /images/orb-still-1200.${ext} 1200w`;

export function OrbStill({ className, state = "idle", sizes = "(min-width: 1024px) 50vw, 90vw" }: { className?: string; state?: string; sizes?: string }) {
  return (
    <picture data-state={state}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      <img
        src="/images/orb-still-1200.webp"
        alt=""
        aria-hidden
        width={1200}
        height={1200}
        decoding="async"
        className={cn("pointer-events-none aspect-square object-contain", className)}
      />
    </picture>
  );
}
