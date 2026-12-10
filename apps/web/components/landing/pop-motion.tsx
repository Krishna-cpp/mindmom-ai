"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import ClickSpark from "./bits/ClickSpark";
import Magnet from "./bits/Magnet";
import TextPressure from "./bits/TextPressure";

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

export function Heartbeat() {
  const enabled = usePopMotion();
  const art = useRef<HTMLDivElement>(null);
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!enabled || event.pointerType !== "mouse" || !art.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    art.current.style.setProperty("--px", `${((event.clientX - rect.left) / rect.width - .5) * 55}px`);
    art.current.style.setProperty("--py", `${((event.clientY - rect.top) / rect.height - .5) * 55}px`);
  }
  return (
    <div aria-hidden className="pop-art-area" onPointerMove={move} onPointerLeave={() => {
      art.current?.style.removeProperty("--px");
      art.current?.style.removeProperty("--py");
    }}>
      <div className="pop-orbit" />
      <div className="pop-heart" ref={art}><div /><div /><span>✦</span></div>
      <span className="pop-art-spark">✳</span>
      <span className="pop-art-spark pop-art-spark-small">✦</span>
    </div>
  );
}

export function PopAction({ href, children }: { href: string; children: ReactNode }) {
  const enabled = usePopMotion();
  return <ClickSpark disabled={!enabled} sparkColor={["#fff8ee", "#ffd23f"]} sparkCount={8}>
    <Magnet disabled={!enabled} maxOffset={5} padding={14}>
      <Link href={href} className="pop-pill pop-primary">{children} <span aria-hidden>↗</span></Link>
    </Magnet>
  </ClickSpark>;
}

export function PopPressure({ text }: { text: string }) {
  const enabled = usePopMotion();
  const [engaged, setEngaged] = useState(false);
  return <span className="pop-pressure" data-pop-line onPointerEnter={event => {
    if (event.pointerType === "mouse") setEngaged(true);
  }}>
    <span className={enabled && engaged ? "pop-pressure-source" : undefined}>{text}</span>
    {enabled && engaged && <span aria-hidden className="pop-pressure-live">
      <TextPressure text={text} fontFamily="Cabinet" fontUrl="" width={false} italic={false} flex={false} />
    </span>}
  </span>;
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
      const lenis = new Lenis({ duration: .95, anchors: false });
      const tick = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      const ctx = gsap.context(() => {
        gsap.from("[data-pop-line]", { yPercent: 18, duration: .8, stagger: .07, ease: "power3.out" });
        const entranceFields: Record<string, string> = {
          why: "#302dc7", manifesto: "#ffe8cc", how: "#ffea8c",
          product: "#251e36", privacy: "#b2f6e3", roles: "#ffc4e3", start: "#ff8b58",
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
