import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "./cn";

/**
 * Card — soft container.
 * variant: surface (default) | raised | sunken | outline | glass | accent | sage | lilac
 * padding: none | sm | md (default) | lg
 * interactive: hover lift + press scale (for tappable cards — wrap in <Link> or render a <button> inside).
 */
export const cardVariants = cva("relative rounded-xl text-ink", {
  variants: {
    variant: {
      surface: "bg-surface ring-1 ring-border/70",
      raised: "bg-surface-raised shadow-md",
      sunken: "bg-surface-sunken",
      outline: "bg-transparent ring-1 ring-border",
      glass: "bg-surface-raised/70 ring-1 ring-white/40 backdrop-blur-xl backdrop-saturate-150 clinic:ring-white/5",
      accent: "bg-accent-soft text-accent-soft-ink",
      sage: "bg-sage-soft text-sage-ink",
      lilac: "bg-lilac-soft text-lilac-ink",
    },
    padding: { none: "", sm: "p-4", md: "p-5 sm:p-6", lg: "p-7 sm:p-9" },
    interactive: {
      true: "transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.985] motion-reduce:transform-none",
      false: "",
    },
  },
  defaultVariants: { variant: "surface", padding: "md", interactive: false },
});

export interface CardProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, variant, padding, interactive, ...props },
  ref,
) {
  return <div ref={ref} className={cn(cardVariants({ variant, padding, interactive }), className)} {...props} />;
});

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-4 flex flex-col gap-1.5", className)} {...props} />;
}
export function CardEyebrow({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-footnote font-medium uppercase tracking-[0.08em] opacity-75", className)} {...props} />;
}
export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-title-3 font-semibold", className)} {...props} />;
}
export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-subhead text-ink-muted", className)} {...props} />;
}
export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(className)} {...props} />;
}
export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-5 flex items-center gap-3", className)} {...props} />;
}
