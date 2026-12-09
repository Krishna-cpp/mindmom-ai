/**
 * Cinematic design-system primitives (server-safe, zero JS):
 * GlassCard / GlassPanel, MonoLabel, DisplayTitle (uppercase condensed serif + one italic emotion word), Scrim.
 */
import * as React from "react";
import { cn } from "../ui/cn";

export function GlassCard({ className, glow, as: Comp = "div", ...rest }: React.HTMLAttributes<HTMLElement> & { glow?: boolean; as?: React.ElementType }) {
  return <Comp className={cn("mm-glass rounded-[var(--mm-radius-xl)] p-6", glow && "mm-glass-glow", className)} {...rest} />;
}

export function GlassPanel({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mm-glass rounded-[var(--mm-radius-2xl)] p-6 sm:p-8", className)} {...rest} />;
}

export function MonoLabel({ className, as: Comp = "span", ...rest }: React.HTMLAttributes<HTMLElement> & { as?: React.ElementType }) {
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
  as?: React.ElementType;
  className?: string;
  size?: "xl" | "lg" | "md";
}) {
  const sz = size === "xl" ? "text-[clamp(2.75rem,8vw,6.5rem)]" : size === "lg" ? "text-[clamp(2.25rem,5.5vw,4.25rem)]" : "text-[clamp(1.75rem,3.6vw,2.75rem)]";
  const italic = em ? <em className="font-display normal-case italic tracking-normal">{em}</em> : null;
  return (
    <Comp className={cn("font-display uppercase tracking-[-0.01em]", sz, "leading-[0.95]", className)}>
      {emFirst && italic}
      {emFirst && " "}
      {lead}
      {!emFirst && italic && " "}
      {!emFirst && italic}
      {tail && " "}
      {tail}
    </Comp>
  );
}

/** Readable-text scrim for copy that sits over a scene. */
export function Scrim({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn("rounded-[var(--mm-radius-xl)] bg-[var(--mm-scrim)] p-5 backdrop-blur-md", className)}>{children}</div>;
}
