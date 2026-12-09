"use client";
import * as React from "react";

/** Fallback for browsers without CSS view timelines: adds `.mm-in` to `.mm-reveal` elements as they enter. */
export function RevealObserver() {
  React.useEffect(() => {
    if (CSS.supports("animation-timeline: view()")) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>(".mm-reveal"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) {
          e.target.classList.add("mm-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
