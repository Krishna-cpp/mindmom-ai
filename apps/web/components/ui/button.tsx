"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import * as React from "react";
import { cn } from "./cn";

/**
 * Button — the one button for both themes.
 *
 * variant: primary | secondary | soft | ghost | outline | inverse | destructive-soft
 * size:    sm (40px tall, 48px hit area) | md (48) | lg (56) | xl (64 — the large pill CTA) | icon (44) | icon-lg (56)
 * shape:   pill (default) | rounded
 * block:   full width
 * Press feedback: CSS spring scale(.97), disabled under prefers-reduced-motion.
 * `asChild` renders the child (e.g. Next <Link>) with button styling.
 */
export const buttonVariants = cva(
  [
    "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-medium",
    "transition-[transform,background-color,color,box-shadow,opacity] duration-200 ease-spring",
    "active:scale-[0.97] motion-reduce:active:scale-100",
    "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus",
    "disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45",
    "[&_svg]:size-[1.15em] [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-ink shadow-sm hover:bg-accent-hover",
        secondary: "bg-surface-raised text-ink shadow-sm ring-1 ring-border hover:ring-border-strong",
        soft: "bg-accent-soft text-accent-soft-ink hover:brightness-[0.97]",
        ghost: "bg-transparent text-ink hover:bg-ink/[0.06]",
        outline: "bg-transparent text-ink ring-1 ring-inset ring-border-strong hover:bg-ink/[0.04]",
        inverse: "bg-ink text-ink-inverse hover:opacity-90",
        "destructive-soft": "bg-destructive-soft text-destructive-soft-ink hover:brightness-[0.97]",
      },
      size: {
        sm: "h-10 px-4 text-subhead before:absolute before:-inset-y-1 before:inset-x-0",
        md: "h-12 px-5 text-callout",
        lg: "h-14 px-7 text-headline",
        xl: "h-16 px-9 text-headline tracking-[-0.01em]",
        icon: "size-11 text-callout",
        "icon-lg": "size-14 text-headline",
      },
      shape: {
        pill: "rounded-pill clinic:rounded-md",
        rounded: "rounded-md",
      },
      block: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "primary", size: "md", shape: "pill", block: false },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, shape, block, asChild, loading, leadingIcon, trailingIcon, children, disabled, type, ...props },
  ref,
) {
  const classes = cn(buttonVariants({ variant, size, shape, block }), className);
  if (asChild) {
    return (
      <Slot ref={ref} className={classes} {...props}>
        {children}
      </Slot>
    );
  }
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 aria-hidden className="animate-spin" /> : leadingIcon}
      {children}
      {trailingIcon}
    </button>
  );
});
