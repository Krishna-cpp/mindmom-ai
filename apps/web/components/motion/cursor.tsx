"use client";

import * as React from "react";

/**
 * Cursor — soft dot + trailing ring for the landing page only. Desktop (fine pointer) only,
 * disabled for reduced motion. Grows over interactive elements; shows a label from
 * `data-cursor="Watch"` attributes. Mount once inside the landing page.
 */
export function Cursor() {
  const dot = React.useRef<HTMLDivElement>(null);
  const ring = React.useRef<HTMLDivElement>(null);
  const label = React.useRef<HTMLSpanElement>(null);
  const [enabled, setEnabled] = React.useState(false);

  React.useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnabled(fine && !reduce);
  }, []);

  React.useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add("has-custom-cursor");
    let x = window.innerWidth / 2,
      y = window.innerHeight / 2,
      rx = x,
      ry = y,
      scale = 1,
      target = 1,
      raf = 0,
      visible = false;

    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!visible) {
        visible = true;
        rx = x;
        ry = y;
        dot.current?.style.setProperty("opacity", "1");
        ring.current?.style.setProperty("opacity", "1");
      }
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("a, button, [role='button'], [data-cursor], input, label");
      const text = el?.dataset.cursor ?? "";
      target = text ? 3.2 : el ? 1.8 : 1;
      if (label.current) {
        label.current.textContent = text;
        label.current.style.opacity = text ? "1" : "0";
      }
    };
    const leave = () => {
      visible = false;
      dot.current?.style.setProperty("opacity", "0");
      ring.current?.style.setProperty("opacity", "0");
    };
    const tick = () => {
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      scale += (target - scale) * 0.18;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale})`;
      if (label.current) label.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(tick);
    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <>
      <div
        ref={ring}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[200] size-9 rounded-full border border-[#2a1b2e]/40 bg-[#f6dccb]/25 opacity-0 backdrop-blur-[1px] transition-opacity duration-300"
      />
      <div
        ref={dot}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[201] size-1.5 rounded-full bg-[#a94f2e] opacity-0 transition-opacity duration-300"
      />
      <span
        ref={label}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[202] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2a1b2e] opacity-0 transition-opacity duration-200"
      />
    </>
  );
}
