"use client";

import { motion, useReducedMotion } from "@/components/motion/lite";
import * as React from "react";
import { cn } from "@/components/ui/cn";

/**
 * RatingScale — a 1–5 word scale drawn as five little "moons" that fill as they rise.
 * No numbers, no emoji, no red: just how full the cup feels. The chosen word is shown below.
 */
export function RatingScale({
  label,
  words,
  value,
  onChange,
  tone = "accent",
  name,
}: {
  label: string;
  words: [string, string, string, string, string];
  value: number | undefined;
  onChange: (v: number) => void;
  tone?: "accent" | "sage" | "lilac";
  name: string;
}) {
  const reduce = useReducedMotion();
  const id = React.useId();
  const fill = { accent: "var(--mm-orb-2)", sage: "var(--mm-sage)", lilac: "var(--mm-lilac)" }[tone];
  const soft = { accent: "var(--mm-accent-soft)", sage: "var(--mm-sage-soft)", lilac: "var(--mm-lilac-soft)" }[tone];
  return (
    <fieldset className="rounded-xl bg-surface-raised p-5 ring-1 ring-border/60" data-testid={`rate-${name}`}>
      <legend className="sr-only">{label}</legend>
      <div className="flex items-baseline justify-between gap-3">
        <p aria-hidden id={`${id}-l`} className="text-headline font-semibold text-ink">
          {label}
        </p>
        <p className={cn("min-h-6 text-subhead font-medium transition-opacity", value ? "text-ink-muted opacity-100" : "opacity-0")} aria-live="polite">
          {value ? words[value - 1] : "·"}
        </p>
      </div>
      <div className="mt-4 flex items-end justify-between gap-2" role="radiogroup" aria-labelledby={`${id}-l`}>
        {words.map((w, i) => {
          const v = i + 1;
          const selected = value === v;
          const level = v / 5;
          return (
            <motion.button
              key={w}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={w}
              data-value={v}
              onClick={() => onChange(v)}
              whileTap={reduce ? undefined : { scale: 0.9 }}
              transition={{ type: "spring", stiffness: 520, damping: 30, mass: 0.6 }}
              className={cn(
                "relative grid size-[54px] place-items-center rounded-full transition-[box-shadow,transform] duration-300",
                selected ? "shadow-md ring-2 ring-offset-2 ring-offset-surface-raised" : "ring-1 ring-border/80",
              )}
              style={{ background: soft, ...(selected ? ({ "--tw-ring-color": fill } as React.CSSProperties) : {}) }}
            >
              <svg viewBox="0 0 40 40" className="size-full" aria-hidden>
                <defs>
                  <clipPath id={`${id}-c${v}`}>
                    <circle cx="20" cy="20" r="20" />
                  </clipPath>
                </defs>
                <g clipPath={`url(#${id}-c${v})`}>
                  <motion.rect
                    x="0"
                    width="40"
                    initial={false}
                    animate={{ y: 40 - 40 * level, height: 40 * level, opacity: selected ? 1 : value ? 0.35 : 0.6 }}
                    transition={{ duration: reduce ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
                    fill={fill}
                  />
                  <path d={`M0 ${40 - 40 * level} Q10 ${38 - 40 * level} 20 ${40 - 40 * level} T40 ${40 - 40 * level}`} stroke="white" strokeOpacity="0.5" fill="none" />
                </g>
              </svg>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-2.5 flex justify-between text-caption text-ink-muted" aria-hidden>
        <span>{words[0]}</span>
        <span>{words[4]}</span>
      </div>
    </fieldset>
  );
}
