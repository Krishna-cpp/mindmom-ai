/**
 * Dark "gallery" arc: tall glowing glass panels on a cylinder inside a dark room (perspective ceiling grid,
 * violet light streaks, reflective floor). CSS 3D only, no WebGL, server component. The real items sit in the
 * middle; dim empty panels (aria-hidden) extend the arc to the edges. Narrow screens: horizontal scroll-snap row.
 */
import { Tilt } from "./fx";
import * as React from "react";
import { cn } from "../ui/cn";

type Item = { title: string; body: string; icon?: React.ReactNode };
const GHOSTS = 4; // empty panels each side (decorative)

export function GalleryArc({ items, className }: { items: Item[]; className?: string }) {
  const slots: Array<Item | null> = [...Array(GHOSTS).fill(null), ...items, ...Array(GHOSTS).fill(null)];
  const mid = (slots.length - 1) / 2;
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* room: ceiling grid in perspective + two light streaks */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[46%] [perspective:600px]">
        <div
          className="absolute inset-x-[-40%] bottom-0 h-[220%] origin-bottom opacity-50 [transform:rotateX(-72deg)]"
          style={{
            backgroundImage:
              "linear-gradient(#ffffff14 1px, transparent 1px), linear-gradient(90deg, #ffffff14 1px, transparent 1px)",
            backgroundSize: "120px 120px",
            maskImage: "linear-gradient(to top, transparent, #000 30%, #000 70%, transparent)",
          }}
        />
        <div className="absolute left-[8%] top-[30%] h-[2px] w-[34%] rotate-[16deg] bg-gradient-to-r from-transparent via-[#8f6bff] to-transparent opacity-70 blur-[1px]" />
        <div className="absolute right-[8%] top-[30%] h-[2px] w-[34%] -rotate-[16deg] bg-gradient-to-r from-transparent via-[#8f6bff] to-transparent opacity-70 blur-[1px]" />
        <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-[#8f6bff88] to-transparent" />
      </div>

      <ul className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-6 pt-10 sm:justify-center sm:gap-3 sm:overflow-visible sm:[perspective:900px] sm:[transform-style:preserve-3d]">
        {slots.map((it, i) => {
          const k = i - mid;
          const a = Math.abs(k);
          const ghost = it === null;
          return (
            <li
              key={it?.title ?? `ghost-${i}`}
              aria-hidden={ghost || undefined}
              className={cn(
                "shrink-0 snap-center sm:w-[212px] sm:[-webkit-box-reflect:below_14px_linear-gradient(transparent_72%,#ffffff14)] sm:[transform:rotateY(var(--ry))_translateZ(var(--tz))]",
                ghost ? "hidden sm:block" : "w-[72vw] max-w-[260px]",
              )}
              style={{ ["--ry" as string]: `${-k * 11}deg`, ["--tz" as string]: `${-Math.pow(a, 1.8) * 22}px`, opacity: ghost ? Math.max(0.35, 0.95 - a * 0.08) : 1 }}
            >
              <Tilt className={cn("rounded-[18px]", ghost && "pointer-events-none")} max={ghost ? 0 : 7}>
              <div
                className={cn(
                  "mm-reveal flex aspect-[3/4.2] flex-col rounded-[18px] border p-5 text-white",
                  ghost ? "border-[#9b7bff88]" : a < 1 ? "border-[#e0d0ff]" : "border-[#c2a6ff]",
                )}
                style={{
                  background: ghost
                    ? "linear-gradient(180deg,#1a1030cc,#0c0716cc), repeating-linear-gradient(90deg,#ffffff07 0 2px,transparent 2px 6px)"
                    : "linear-gradient(180deg,#2a1a4a,#160d29)",
                  boxShadow: ghost
                    ? "0 0 22px -4px #8f6bff88, inset 0 0 18px -8px #b99bff66"
                    : `0 0 0 1.5px #c9b2ffaa, 0 0 ${a < 1 ? 60 : 40}px 0px #9b6bff${a < 1 ? "ee" : "bb"}, inset 0 0 34px -6px #b99bffaa`,
                }}
              >
                {it && (
                  <>
                    {it.icon && <div className="mb-auto text-[#c9b2ff]">{it.icon}</div>}
                    <h3 className="mt-8 font-display text-[1.65rem] uppercase leading-none tracking-[-0.01em] text-white">{it.title}</h3>
                    <p className="mt-3 text-[15px] leading-snug text-[#eee8f8]">{it.body}</p>
                  </>
                )}
              </div>
              </Tilt>
            </li>
          );
        })}
      </ul>
      {/* glowing rim of the floor */}
      <div aria-hidden className="pointer-events-none relative z-10 mx-auto -mt-3 hidden h-[3px] w-[92%] rounded-[50%] bg-gradient-to-r from-transparent via-[#a98bff] to-transparent shadow-[0_0_30px_6px_#8f6bff88] sm:block" />
      <div aria-hidden className="pointer-events-none mx-auto hidden h-40 w-[90%] bg-[radial-gradient(ellipse_at_top,#6d4bd633,transparent_70%)] sm:block" />
    </div>
  );
}
