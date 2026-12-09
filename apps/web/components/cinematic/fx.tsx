"use client";
/**
 * Small motion primitives for the landing page and the mother app (feel borrowed from an "editorial premium" style
 * guide; no animation library: CSS transitions driven by a few pointer / scroll / intersection hooks).
 * Every effect is a no-op under prefers-reduced-motion, and pointer effects are off on touch (pointer: coarse).
 * Never wrap help / crisis UI in any of these.
 */
import * as React from "react";
import { cn } from "../ui/cn";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = () => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

/** Main buttons drift a little toward the cursor. */
export function Magnetic({ children, strength = 0.3, className }: { children: React.ReactNode; strength?: number; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const on = React.useRef(false);
  React.useEffect(() => {
    on.current = finePointer() && !reduced();
  }, []);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !on.current || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.dataset.active = "true";
    el.style.setProperty("--mx", `${(e.clientX - r.left - r.width / 2) * strength}px`);
    el.style.setProperty("--my", `${(e.clientY - r.top - r.height / 2) * strength}px`);
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.dataset.active = "false";
    el.style.setProperty("--mx", "0px");
    el.style.setProperty("--my", "0px");
  };
  return (
    <span ref={ref} className={cn("mm-magnetic", className)} onPointerMove={move} onPointerLeave={leave}>
      {children}
    </span>
  );
}

/** Subtle 3D tilt that follows the pointer, with a moving glare highlight. */
export function Tilt({ children, className, max = 7 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const on = React.useRef(false);
  React.useEffect(() => {
    on.current = finePointer() && !reduced();
  }, []);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !on.current || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.dataset.active = "true";
    el.style.setProperty("--ry2", `${(x - 0.5) * 2 * max}deg`);
    el.style.setProperty("--rx", `${(0.5 - y) * 2 * max}deg`);
    el.style.setProperty("--gx", `${x * 100}%`);
    el.style.setProperty("--gy", `${y * 100}%`);
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.dataset.active = "false";
    el.style.setProperty("--ry2", "0deg");
    el.style.setProperty("--rx", "0deg");
  };
  return (
    <div ref={ref} className={cn("mm-tilt relative", className)} onPointerMove={move} onPointerLeave={leave}>
      {children}
      <span aria-hidden className="mm-glare z-20" />
    </div>
  );
}

/** Counts up to `to` when scrolled into view. Renders the final value on the server (no-JS / reduced motion). */
export function CountUp({ to, decimals = 0, prefix = "", suffix = "", duration = 1800 }: { to: number; decimals?: number; prefix?: string; suffix?: string; duration?: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [v, setV] = React.useState(to);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return; // already on screen: don't reset what the reader sees
    setV(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 4); // ease-out, close to the shared curve
        setV(to * eased);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, duration]);
  const text = v.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <span ref={ref} className="tabular-nums" aria-label={`${prefix}${to.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`}>
      <span aria-hidden>{prefix}{text}{suffix}</span>
    </span>
  );
}

/** A line whose words light up one by one as it scrolls through the viewport. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = React.useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");
  React.useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-w]"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the line's top is at 85% of the viewport, 1 when its bottom reaches 40%
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.85 - vh * 0.4 + r.height)));
      const lit = p * spans.length;
      spans.forEach((s, i) => (s.style.opacity = String(0.18 + 0.82 * Math.min(1, Math.max(0, lit - i)))));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <span key={i} data-w className="transition-opacity duration-200">
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}

/** Fixed header: transparent over the hero, plum once scrolled; hides on scroll down, returns on scroll up. */
export function AutoHideHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let prev = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      el.dataset.scrolled = String(y > 40);
      // never hide while keyboard focus is inside the header
      el.dataset.hidden = String(!reduced() && y > prev && y > 240 && !el.contains(document.activeElement));
      prev = y;
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    el.addEventListener("focusin", () => (el.dataset.hidden = "false"));
    return () => {
      window.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <header ref={ref} data-hidden="false" data-scrolled="false" className={cn("mm-header data-[scrolled=true]:bg-[#21152Fe6]", className)}>
      {children}
    </header>
  );
}
