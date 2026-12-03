"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "@/components/motion/lite";
import * as React from "react";
import { dur, ease } from "./tokens";

/**
 * Reveal — fade + rise when scrolled into view (once). Works anywhere (no GSAP needed).
 * <Reveal delay={0.1}><Card/></Reveal>
 */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  as = "div",
  ...props
}: { children: React.ReactNode; delay?: number; y?: number; as?: "div" | "section" | "li" | "span" } & HTMLMotionProps<"div">) {
  const reduce = useReducedMotion();
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp
      initial={reduce ? { opacity: 0 } : { opacity: 0, y }}
      whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: dur.slower, ease: ease.out, delay }}
      {...props}
    >
      {children}
    </Comp>
  );
}

/**
 * Press — wrap any element for the system's haptic-like spring press (scale .97).
 * Buttons/Chips already have it; use this for custom tappables (cards, mood faces).
 */
export function Press({ children, className, ...props }: HTMLMotionProps<"div">) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 520, damping: 30, mass: 0.6 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
