/**
 * Dark "gallery" arc of glowing glass cards, CSS 3D only (no WebGL). Cards sit on a gentle curve;
 * on narrow screens it becomes a horizontal scroll-snap row. Server component.
 */
import * as React from "react";
import { cn } from "../ui/cn";

export function GalleryArc({ items, className }: { items: Array<{ title: string; body: string; icon?: React.ReactNode }>; className?: string }) {
  const n = items.length;
  return (
    <div className={cn("relative", className)}>
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-6 sm:justify-center sm:overflow-visible sm:[perspective:1100px] sm:[transform-style:preserve-3d]">
        {items.map((it, i) => {
          const k = i - (n - 1) / 2;
          return (
            <li
              key={it.title}
              className="w-[78vw] max-w-[260px] shrink-0 snap-center sm:w-[220px] sm:[transform:rotateY(var(--ry))_translateZ(var(--tz))]"
              style={{ ["--ry" as string]: `${-k * 14}deg`, ["--tz" as string]: `${-Math.abs(k) * 60}px` }}
            >
              <div className="mm-glass mm-glass-glow mm-reveal h-full rounded-[22px] p-6 text-[var(--mm-ink)]">
                {it.icon && <div className="mb-6 text-[var(--mm-accent)]">{it.icon}</div>}
                <h3 className="font-display text-2xl uppercase leading-none tracking-[-0.01em]">{it.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--mm-ink-muted)]">{it.body}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="pointer-events-none mx-auto -mt-2 h-px w-3/4 bg-gradient-to-r from-transparent via-[#aa96d5aa] to-transparent shadow-[0_0_24px_4px_#aa96d566]" />
    </div>
  );
}
