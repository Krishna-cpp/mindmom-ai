"use client";

import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import * as React from "react";
import { cn } from "@/components/ui/cn";

/**
 * Judge-mode callout: a numbered badge plus a short plain-language note.
 * Rendered absolutely inside a positioned parent; `side` sets which way the arrow points.
 */
export function JudgeNote({
  show,
  n,
  children,
  className,
  side = "up",
  testId,
}: {
  show: boolean;
  n: number;
  children: React.ReactNode;
  className?: string;
  side?: "up" | "down" | "left" | "right";
  testId?: string;
}) {
  const reduce = useReducedMotion();
  const off = { up: { y: 8 }, down: { y: -8 }, left: { x: 8 }, right: { x: -8 } }[side];
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          data-testid={testId ?? `judge-${n}`}
          role="note"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, ...off }}
          animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 30, delay: reduce ? 0 : 0.05 * n }}
          className={cn(
            "pointer-events-auto absolute z-30 flex max-w-[330px] items-start gap-2.5 rounded-lg bg-[#F5EFE6] p-3 pr-4 text-[13.5px] leading-snug text-[#2A1B2E] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)] ring-1 ring-black/10",
            className,
          )}
        >
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#A3472A] font-mono text-[12px] font-bold text-white">{n}</span>
          <span className="pt-0.5">{children}</span>
          <span
            aria-hidden
            className={cn(
              "absolute size-3 rotate-45 bg-[#F5EFE6]",
              side === "up" && "-top-1.5 left-6",
              side === "down" && "-bottom-1.5 left-6",
              side === "left" && "-left-1.5 top-4",
              side === "right" && "-right-1.5 top-4",
            )}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
