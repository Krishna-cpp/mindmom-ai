"use client";
/**
 * motion/lite: a zero-dependency stand-in for the small part of framer-motion this app used.
 *
 * Redesign rule: no decorative motion. Elements render as plain HTML/SVG. An element that declares
 * an entrance (`initial`) gets one short CSS fade (`.mm-enter`, 180 ms, disabled under
 * prefers-reduced-motion). Animation-only props are dropped. Exit animations, layout animations,
 * drag gestures and scroll-linked transforms are intentionally not supported.
 */
import * as React from "react";

const MOTION_PROPS = new Set([
  "initial", "animate", "exit", "transition", "variants", "whileHover", "whileTap", "whileFocus", "whileInView",
  "viewport", "layout", "layoutId", "drag", "dragControls", "dragListener", "dragConstraints", "dragElastic",
  "dragMomentum", "onDragEnd", "onDragStart", "onDrag", "custom", "onAnimationComplete", "onAnimationStart",
]);

type AnyProps = Record<string, unknown> & { className?: string; style?: React.CSSProperties; children?: React.ReactNode };

function strip(props: AnyProps) {
  const out: AnyProps = {};
  for (const [k, v] of Object.entries(props)) if (!MOTION_PROPS.has(k)) out[k] = v;
  // Static end state: if `animate` is a plain style-like object, apply it (e.g. width/opacity targets).
  const anim = props.animate;
  if (anim && typeof anim === "object" && !Array.isArray(anim)) {
    const st: React.CSSProperties = {};
    for (const [k, v] of Object.entries(anim as Record<string, unknown>)) {
      if (typeof v === "number" || typeof v === "string") (st as Record<string, unknown>)[k] = v;
    }
    out.style = { ...st, ...(props.style ?? {}) };
  }
  if (props.initial !== undefined && props.initial !== false) {
    out.className = [props.className, "mm-enter"].filter(Boolean).join(" ");
  }
  return out;
}

const cache = new Map<string, React.ForwardRefExoticComponent<AnyProps & React.RefAttributes<Element>>>();
function make(tag: string) {
  let C = cache.get(tag);
  if (!C) {
    C = React.forwardRef<Element, AnyProps>(function MotionLite(props, ref) {
      return React.createElement(tag, { ...strip(props), ref });
    });
    C.displayName = `motion.${tag}`;
    cache.set(tag, C);
  }
  return C;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const motion: Record<string, React.ComponentType<any>> = new Proxy({}, { get: (_t, tag: string) => make(tag) });

export function AnimatePresence({ children }: { children?: React.ReactNode; initial?: boolean; mode?: string; custom?: unknown; onExitComplete?: () => void }) {
  return <>{children}</>;
}

export function LayoutGroup({ children }: { children?: React.ReactNode; id?: string }) {
  return <>{children}</>;
}

/** Same contract as framer-motion's hook: true when the user prefers reduced motion. */
export function useReducedMotion(): boolean {
  const [reduce, setReduce] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const on = () => setReduce(mq.matches || root.classList.contains("mm-reduced-motion"));
    const observer = new MutationObserver(on);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    on();
    mq.addEventListener("change", on);
    return () => {
      mq.removeEventListener("change", on);
      observer.disconnect();
    };
  }, []);
  return reduce;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type HTMLMotionProps<T extends keyof React.JSX.IntrinsicElements = "div"> = React.ComponentProps<T> & Record<string, any>;
export type PanInfo = { offset: { x: number; y: number }; velocity: { x: number; y: number } };
export function useDragControls() {
  return { start: (_e?: unknown) => {} };
}
