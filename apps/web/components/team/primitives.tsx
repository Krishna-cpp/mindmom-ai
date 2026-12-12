/**
 * Shared team UI primitives (server-safe, zero JS): glass surfaces, mono labels, and display titles.
 */
import * as React from "react";
import { cn } from "../ui/cn";

export function GlassCard({ className, glow, as: Comp = "div", ...rest }: React.HTMLAttributes<HTMLElement> & { glow?: boolean; as?: keyof HTMLElementTagNameMap }) {
  return <Comp className={cn("mm-card rounded-[var(--mm-radius-xl)] p-6", glow && "mm-card-lift", className)} {...rest} />;
}

export function GlassPanel({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mm-card rounded-[var(--mm-radius-2xl)] p-6 sm:p-8", className)} {...rest} />;
}

export function MonoLabel({ className, as: Comp = "span", ...rest }: React.HTMLAttributes<HTMLElement> & { as?: keyof HTMLElementTagNameMap }) {
  return <Comp className={cn("font-mono text-[11px] font-medium uppercase tracking-[0.14em]", className)} {...rest} />;
}

/**
 * <DisplayTitle lead="Every mother deserves to be" em="heard" />: renders the caps statement with the emotional word in
 * italic. `em` may also come first (`emFirst`), as in the references' "Where / AMBITIOUS IDEAS…" composition.
 */
export function DisplayTitle({
  lead,
  em,
  tail,
  emFirst,
  as: Comp = "h1",
  className,
  size = "xl",
}: {
  lead: React.ReactNode;
  em?: React.ReactNode;
  tail?: React.ReactNode;
  emFirst?: boolean;
  as?: keyof HTMLElementTagNameMap;
  className?: string;
  size?: "xl" | "lg" | "md";
}) {
  const sz = size === "xl" ? "text-[clamp(2.75rem,8vw,6.5rem)]" : size === "lg" ? "text-[clamp(2.25rem,5.5vw,4.25rem)]" : "text-[clamp(1.75rem,3.6vw,2.75rem)]";
  const italic = em ? <em>{em}</em> : null;
  const out = emFirst ? <>{italic} {lead}{tail && " "}{tail}</> : <>{lead}{italic && " "}{italic}{tail && " "}{tail}</>;
  return (
    <Comp className={cn("font-display tracking-[-0.03em]", sz, "leading-[0.98]", className)}>
      {out}
    </Comp>
  );
}
