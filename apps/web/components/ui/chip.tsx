import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "./cn";

/**
 * Chip — small label / filter / status pill.
 * tone: neutral | accent | sage | lilac | honey | inverse | outline
 *       tier-low | tier-watch | tier-elevated | tier-urgent   (CLINIC THEME ONLY — never on mother screens)
 * size: sm | md | lg
 * Pass `onClick` (+ `selected`) to get a toggle chip: <button aria-pressed>, 44px+ hit area.
 * `dot` shows a leading status dot (use with tier tones so status isn't colour-only — always keep the text label).
 */
export const chipVariants = cva(
  "relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill font-medium [&_svg]:size-[1.1em]",
  {
    variants: {
      tone: {
        neutral: "bg-surface-sunken text-ink-muted",
        accent: "bg-accent-soft text-accent-soft-ink",
        sage: "bg-sage-soft text-sage-ink",
        lilac: "bg-lilac-soft text-lilac-ink",
        honey: "bg-honey-soft text-honey-ink",
        inverse: "bg-ink text-ink-inverse",
        outline: "text-ink-muted ring-1 ring-inset ring-border",
        "tier-low": "bg-tier-low-soft text-tier-low",
        "tier-watch": "bg-tier-watch-soft text-tier-watch",
        "tier-elevated": "bg-tier-elevated-soft text-tier-elevated",
        "tier-urgent": "bg-[var(--mm-tier-urgent-badge,#8f1d2c)] text-[var(--mm-tier-urgent-badge-ink,#ffffff)]",
      },
      size: { sm: "h-6 px-2.5 text-caption", md: "h-8 px-3.5 text-footnote", lg: "h-10 px-4 text-subhead" },
    },
    defaultVariants: { tone: "neutral", size: "md" },
  },
);

export interface ChipProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "onClick">,
    VariantProps<typeof chipVariants> {
  dot?: boolean;
  selected?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  icon?: React.ReactNode;
}

export function Chip({ className, tone, size, dot, selected, onClick, icon, children, ...props }: ChipProps) {
  const inner = (
    <>
      {dot && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />}
      {icon}
      {children}
    </>
  );
  if (onClick) {
    return (
      <button
        type="button"
        aria-pressed={!!selected}
        onClick={onClick}
        className={cn(
          chipVariants({ tone: selected ? "inverse" : tone, size }),
          "transition-[background-color,color,opacity] duration-150 ease-out active:opacity-80",
          "before:absolute before:-inset-y-2 before:inset-x-0",
          className,
        )}
        {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
      >
        {inner}
      </button>
    );
  }
  return (
    <span className={cn(chipVariants({ tone, size }), className)} {...props}>
      {inner}
    </span>
  );
}

/** Clinic tier chip with the canonical label. */
export type Tier = "low" | "watch" | "elevated" | "urgent";
export function TierChip({ tier, label, size = "md" }: { tier: Tier; label: string; size?: "sm" | "md" | "lg" }) {
  return (
    <Chip tone={`tier-${tier}`} size={size} dot data-tier={tier}>
      {label}
    </Chip>
  );
}
