"use client";
/**
 * Landing backdrop: ONE continuous lavender world behind the whole scroll story.
 * - Sky tint changes dusk → night (gallery) → dawn with pure CSS scroll timelines (`.mm-sky-*` in globals.css).
 * - The single shared particle canvas (sculpture mode) sits fixed behind the copy; its bloom opens with scroll.
 * The scroll listener is passive and rAF-throttled; with reduced motion the Scene shows its static still.
 */
import * as React from "react";
import { Scene } from "../cinematic/scene/scene";
import { BloomStill, LavenderWorld } from "../cinematic/world";

export function WorldBackdrop() {
  const [bloom, setBloom] = React.useState(0.25);
  React.useEffect(() => {
    let raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
        const p = scrollY / max;
        // open across the first half, gently close back into a bud at dawn
        setBloom(0.25 + 0.75 * Math.sin(Math.min(1, p) * Math.PI * 0.9));
      });
    };
    addEventListener("scroll", on, { passive: true });
    return () => {
      removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div aria-hidden className="fixed inset-0 -z-10">
      <LavenderWorld />
      <div className="mm-sky-night absolute inset-0"><LavenderWorld variant="night" /></div>
      <div className="mm-sky-dawn absolute inset-0"><LavenderWorld variant="dawn" /></div>
      <Scene
        mode="sculpture"
        bloom={bloom}
        className="absolute inset-x-0 top-[0%] mx-auto h-[64vh] max-w-[1000px]"
        still={<BloomStill className="mx-auto h-full" />}
      />
    </div>
  );
}
