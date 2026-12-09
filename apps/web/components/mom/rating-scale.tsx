"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";

/**
 * RatingScale — a 1–5 word scale: five plain circles that fill a little more each step.
 * No numbers, no emoji, no red. The chosen word is shown beside the label.
 * `tone` is accepted for API compatibility; the scale always uses the single accent colour.
 */
export function RatingScale({
  label,
  words,
  value,
  onChange,
  name,
}: {
  label: string;
  words: [string, string, string, string, string];
  value: number | undefined;
  onChange: (v: number) => void;
  tone?: "accent" | "sage" | "lilac";
  name: string;
}) {
  const id = React.useId();
  return (
    <fieldset data-testid={`rate-${name}`}>
      <legend className="sr-only">{label}</legend>
      <div className="flex items-baseline justify-between gap-3">
        <p aria-hidden id={`${id}-l`} className="text-headline font-medium text-ink">
          {label}
        </p>
        <p className="min-h-6 text-callout text-ink-muted" aria-live="polite">
          {value ? words[value - 1] : ""}
        </p>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2" role="radiogroup" aria-labelledby={`${id}-l`}>
        {words.map((w, i) => {
          const v = i + 1;
          const selected = value === v;
          const pct = (v / 5) * 100;
          return (
            <button
              key={w}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={w}
              data-value={v}
              onClick={() => onChange(v)}
              className={cn(
                "relative size-[52px] min-h-11 min-w-11 overflow-hidden rounded-full motion-safe:transition-[box-shadow,opacity] active:opacity-70",
                selected ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : "ring-1 ring-border-strong",
              )}
            >
              <span
                aria-hidden
                className={cn("absolute inset-x-0 bottom-0 bg-accent transition-opacity duration-150", selected ? "opacity-100" : "opacity-25")}
                style={{ height: `${pct}%` }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-callout text-ink-subtle" aria-hidden>
        <span>{words[0]}</span>
        <span>{words[4]}</span>
      </div>
    </fieldset>
  );
}
