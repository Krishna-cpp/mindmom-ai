"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";

/**
 * Judge-mode callout: a numbered marker plus a short plain-language note.
 * Hidden unless judge mode is on. Rendered absolutely inside a positioned parent;
 * `side` is kept for call-site compatibility (no arrow is drawn).
 */
export function JudgeNote({
  show,
  n,
  children,
  className,
  testId,
}: {
  show: boolean;
  n: number;
  children: React.ReactNode;
  className?: string;
  side?: "up" | "down" | "left" | "right";
  testId?: string;
}) {
  if (!show) return null;
  return (
    <div
      data-testid={testId ?? `judge-${n}`}
      role="note"
      className={cn(
        "mm-enter pointer-events-auto absolute z-30 flex max-w-[320px] items-start gap-2.5 rounded-[10px] bg-surface-raised p-3 text-[13px] leading-snug text-ink shadow-lg ring-1 ring-border",
        className,
      )}
    >
      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-accent font-mono text-[12px] font-semibold text-accent-ink">{n}</span>
      <span>{children}</span>
    </div>
  );
}
