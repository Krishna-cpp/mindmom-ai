"use client";

import { LayoutGroup, motion, useReducedMotion } from "@/components/motion/lite";
import * as React from "react";
import { spring } from "../motion/tokens";
import { cn } from "./cn";

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** accessible label if `label` is icon-only */
  ariaLabel?: string;
}

/**
 * SegmentedControl — iOS-style single choice with a sliding thumb.
 * Keyboard: arrow keys move selection (radiogroup semantics).
 *
 * <SegmentedControl value={v} onValueChange={setV} options={[{value:"day",label:"Day"},{value:"week",label:"Week"}]} />
 */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  size = "md",
  block,
  className,
  "aria-label": ariaLabel,
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: SegmentOption<T>[];
  size?: "sm" | "md" | "lg";
  block?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const id = React.useId();
  const reduce = useReducedMotion();
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + options.length) % options.length;
    onValueChange(options[next].value);
    refs.current[next]?.focus();
  };

  const h = size === "sm" ? "h-9" : size === "lg" ? "h-12" : "h-11";
  const text = size === "sm" ? "text-footnote" : size === "lg" ? "text-callout" : "text-subhead";

  return (
    <LayoutGroup id={id}>
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        className={cn(
          "relative inline-flex rounded-pill bg-surface-sunken p-1 ring-1 ring-inset ring-border/60",
          block && "flex w-full",
          className,
        )}
      >
        {options.map((opt, i) => {
          const selected = opt.value === value;
          return (
            <button
              key={opt.value}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={opt.ariaLabel}
              tabIndex={selected ? 0 : -1}
              onClick={() => onValueChange(opt.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "relative z-0 inline-flex flex-1 items-center justify-center gap-1.5 rounded-pill px-4 font-medium",
                "transition-colors duration-200 active:scale-[0.97] motion-reduce:active:scale-100",
                "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
                h,
                text,
                selected ? "text-ink" : "text-ink-muted hover:text-ink",
              )}
            >
              {selected && (
                <motion.span
                  layoutId="thumb"
                  transition={reduce ? { duration: 0 } : spring.snappy}
                  className="absolute inset-0 -z-10 rounded-pill bg-surface-raised shadow-sm ring-1 ring-border/50 clinic:bg-white/10 clinic:ring-white/5"
                />
              )}
              {opt.icon}
              {opt.label}
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
