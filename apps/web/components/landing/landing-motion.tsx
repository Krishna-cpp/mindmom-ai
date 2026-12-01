"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as React from "react";

gsap.registerPlugin(ScrollTrigger);

/**
 * LandingMotion — one place for all scroll-driven GSAP on the landing page. Wires behaviour
 * to data attributes so section components stay declarative:
 *
 *   data-fade               fade + rise when entering
 *   data-fade-stagger       children fade in with stagger
 *   data-scrub-words        container; its [data-scrub-word] spans light up as you scroll
 *   data-hero-orb           hero orb drifts/shrinks as hero scrolls away
 *   data-parallax="0.2"     y-parallax by factor
 *   data-drift              drift-band svg: [data-drift-line] draws, [data-drift-step] appear in order
 *   data-flow               privacy: [data-flow-chip] travel from phone to care team
 *   data-count              count-up number (data-count="22" data-decimals="0")
 *
 * Does nothing under prefers-reduced-motion (everything renders in its final state).
 */
export function LandingMotion() {
  React.useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-fade]").forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          y: 40,
          duration: 1.1,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-fade-stagger]").forEach((el) => {
        gsap.from(el.children, {
          autoAlpha: 0,
          y: 36,
          duration: 1,
          ease: "expo.out",
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-scrub-words]").forEach((el) => {
        const words = el.querySelectorAll("[data-scrub-word]");
        gsap.fromTo(
          words,
          { opacity: 0.14 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.08,
            scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: 0.6 },
          },
        );
      });

      const orb = document.querySelector<HTMLElement>("[data-hero-orb]");
      if (orb) {
        gsap.to(orb, {
          yPercent: 28,
          scale: 0.72,
          rotate: 8,
          ease: "none",
          scrollTrigger: { trigger: orb.closest("section") ?? orb, start: "top top", end: "bottom top", scrub: true },
        });
      }

      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        const f = parseFloat(el.dataset.parallax || "0.15");
        gsap.fromTo(
          el,
          { yPercent: -f * 50 },
          {
            yPercent: f * 50,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-drift]").forEach((root) => {
        const line = root.querySelector<SVGPathElement>("[data-drift-line]");
        const steps = root.querySelectorAll<HTMLElement>("[data-drift-step]");
        const band = root.querySelector<SVGElement>("[data-drift-band]");
        const tl = gsap.timeline({
          scrollTrigger: { trigger: root, start: "top 70%", end: "bottom 35%", scrub: 0.8 },
        });
        if (band) tl.from(band, { scaleX: 0, transformOrigin: "0% 50%", duration: 0.25, ease: "none" }, 0);
        if (line) {
          const len = line.getTotalLength();
          gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
          tl.to(line, { strokeDashoffset: 0, duration: 1, ease: "none" }, 0.05);
        }
        steps.forEach((s) => {
          const at = parseFloat(s.dataset.driftStep || "0.5");
          tl.from(s, { autoAlpha: 0, scale: 0.6, transformOrigin: "50% 50%", duration: 0.08, ease: "back.out(2)" }, at);
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-flow]").forEach((root) => {
        const chips = root.querySelectorAll<HTMLElement>("[data-flow-chip]");
        gsap.from(chips, {
          x: () => -(root.clientWidth * 0.35),
          autoAlpha: 0,
          filter: "blur(6px)",
          stagger: 0.12,
          ease: "expo.out",
          duration: 1.4,
          scrollTrigger: { trigger: root, start: "top 70%", once: true },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
        const end = parseFloat(el.dataset.count || "0");
        const decimals = parseInt(el.dataset.decimals || "0", 10);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: end,
          duration: 1.8,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
          onUpdate: () => {
            el.textContent = obj.v.toFixed(decimals);
          },
        });
      });
    });

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    return () => ctx.revert();
  }, []);

  return null;
}
