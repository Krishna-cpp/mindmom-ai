"use client";
import * as React from "react";

/**
 * Adds `.mm-in` to `.mm-reveal` (fade-up) and `.mm-words` (word-by-word headline) elements as they scroll into view.
 * Hidden-before-reveal styles only apply under html.mm-motion (see <MotionGate>), so if this never runs, or motion is
 * reduced, everything is simply visible.
 */
export function RevealObserver() {
  React.useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".mm-reveal, .mm-words"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("mm-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("mm-in");
            io.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}

/**
 * Turns the motion system on for this page (html.mm-motion) before first paint, unless the visitor prefers reduced
 * motion. Render it at the top of the landing page and the mother shell only: staff, ASHA, family, admin and crisis
 * surfaces never get it, so they stay still.
 */
export function MotionGate() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: "try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('mm-motion')}catch(e){}",
      }}
    />
  );
}
