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
  reveal,
}: {
  lead: React.ReactNode;
  em?: React.ReactNode;
  tail?: React.ReactNode;
  emFirst?: boolean;
  as?: React.ElementType;
  className?: string;
  size?: "xl" | "lg" | "md";
  /** word-by-word mask reveal: "load" (above the fold) or "scroll" (when it enters the viewport) */
  reveal?: "load" | "scroll";
}) {
  const sz = size === "xl" ? "text-[clamp(2.75rem,8vw,6.5rem)]" : size === "lg" ? "text-[clamp(2.25rem,5.5vw,4.25rem)]" : "text-[clamp(1.75rem,3.6vw,2.75rem)]";
  let i = 0;
  // split plain strings into masked words; anything else (rich nodes) is kept whole as one "word"
  const words = (node: React.ReactNode, key: string) => {
    if (!reveal) return node;
    const parts = typeof node === "string" ? node.split(" ").filter(Boolean) : [node];
    return parts.map((w, j) => (
      <React.Fragment key={`${key}${j}`}>
        <span className="mm-w"><span style={{ ["--i" as string]: i++ }}>{w}</span></span>
        {j < parts.length - 1 ? " " : null}
      </React.Fragment>
    ));
  };
  const italic = em ? <em className="font-display normal-case italic tracking-normal">{words(em, "e")}</em> : null;
  const lead_ = emFirst ? null : words(lead, "l");
  const out = emFirst ? (
    <>{italic} {words(lead, "l")}{tail && " "}{words(tail, "t")}</>
  ) : (
    <>{lead_}{italic && " "}{italic}{tail && " "}{words(tail, "t")}</>
  );
  return (
    <Comp className={cn("font-display uppercase tracking-[-0.01em]", sz, "leading-[0.95]", reveal === "load" && "mm-words-load", reveal === "scroll" && "mm-words", className)}>
      {out}
    </Comp>
  );
}

/**
 * Section header, one pattern everywhere on the landing page: mono kicker with a short leading rule, then a big
 * caps title with exactly one italic word (revealed word by word as it scrolls in).
 */
export function SectionHeader({
  label,
  lead,
  em,
  tone = "light",
  align = "left",
  className,
}: {
  label: string;
  lead: string;
  em?: string;
  tone?: "light" | "dark";
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={cn(align === "center" && "text-center", className)}>
      <MonoLabel as="p" className={cn("mm-reveal inline-flex items-center gap-3 before:h-px before:w-6 before:bg-current", tone === "dark" ? "text-[#c9b2ff]" : "text-[#5b3f8c]")}>
        {label}
      </MonoLabel>
      <DisplayTitle as="h2" size="lg" lead={lead} em={em} reveal="scroll" className={cn("mt-4", tone === "dark" ? "text-white" : "text-[#21152F]")} />
    </div>
  );
}

/** Readable-text scrim for copy that sits over a scene. */
export function Scrim({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn("rounded-[var(--mm-radius-xl)] bg-[var(--mm-scrim)] p-5 backdrop-blur-md", className)}>{children}</div>;
}
