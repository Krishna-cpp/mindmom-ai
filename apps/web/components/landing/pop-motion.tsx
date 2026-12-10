"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import Magnet from "./bits/Magnet";

export function usePopMotion() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: no-preference)");
    const update = () => setEnabled(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return enabled;
}

export function PopAction({ href, children }: { href: string; children: ReactNode }) {
  const enabled = usePopMotion();
  return <Magnet disabled={!enabled} maxOffset={2} padding={12} tilt={0} scale={1} spring={{ stiffness: 35, damping: 12, mass: 1 }}>
    <Link href={href} className="pop-pill pop-primary">{children} <span aria-hidden>↗</span></Link>
  </Magnet>;
}

export function PopMotion() {
  const enabled = usePopMotion();
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let teardown: (() => void) | undefined;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("lenis")]).then(([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
      const page = document.querySelector<HTMLElement>("[data-pop]");
      if (cancelled || !page) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ duration: 1.1, anchors: false });
      const tick = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      const ctx = gsap.context(() => {
        gsap.from("[data-pop-line]", { yPercent: 7, duration: 1.1, stagger: .08, ease: "power2.out" });
        const entranceFields: Record<string, string> = {
          why: "#efe3d8", manifesto: "#252633", how: "#dcb8ad",
          product: "#261d19", privacy: "#e9ddd0", roles: "#282c39", start: "#eee1d6",
        };
        for (const field of page.querySelectorAll<HTMLElement>("section[data-field]")) {
          const entrance = entranceFields[field.id];
          if (!entrance) continue;
          gsap.fromTo(field, { "--field": entrance }, {
            "--field": field.dataset.field,
            ease: "none",
            scrollTrigger: { trigger: field, start: "top 96%", end: "top 32%", scrub: true },
          });
        }
      }, page);
      const desktop = gsap.matchMedia();
      desktop.add("(min-width: 960px) and (min-height: 740px)", () => {
        const section = page.querySelector<HTMLElement>("#how");
        const viewport = section?.querySelector<HTMLElement>("[data-pop-window]");
        const track = viewport?.querySelector<HTMLElement>("[data-pop-track]");
        if (!section || !viewport || !track) return;
        const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
        if (!distance() || section.offsetHeight >= window.innerHeight) return;
        viewport.dataset.pinned = "true";
        const slide = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: section, start: "top top", end: () => `+=${distance()}`,
            pin: true, scrub: true, invalidateOnRefresh: true,
          },
        });
        function revealFocus(event: FocusEvent) {
          const target = event.target;
          const trigger = slide.scrollTrigger;
          if (!(target instanceof HTMLElement) || !trigger || !viewport || !track) return;
          const bounds = target.getBoundingClientRect();
          if (bounds.left >= 0 && bounds.right <= viewport.clientWidth) return;
          const offset = bounds.left - track.getBoundingClientRect().left;
          lenis.scrollTo(trigger.start + Math.max(0, Math.min(distance(), offset - 48)), { immediate: true });
        }
        viewport.addEventListener("focusin", revealFocus);
        return () => {
          delete viewport.dataset.pinned;
          viewport.removeEventListener("focusin", revealFocus);
        };
      });
      teardown = () => {
        desktop.revert();
        ctx.revert();
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    }).catch(() => { /* Static layout remains usable if an enhancement cannot load. */ });
    return () => { cancelled = true; teardown?.(); };
  }, [enabled]);
  return null;
}
