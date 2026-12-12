import * as React from "react";
import { cn } from "../ui/cn";

/** Logo mark — a flat terracotta circle with a crescent "embrace". Inherits size from font-size (1em) unless `size` is set. */
export function LogoMark({ size, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size ?? "1em"}
      height={size ?? "1em"}
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <circle cx="32" cy="32" r="30" fill="var(--mm-accent)" />
      <path d="M14 36c3 9 10 14 18 14s15-5 18-14" fill="none" stroke="var(--mm-accent-ink)" strokeOpacity=".9" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** Wordmark set in the team's Cormorant display face. */
export function Logo({ className, showMark = true }: { className?: string; showMark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-[1.6rem] font-normal leading-none tracking-tight text-ink", className)}>
      {showMark && <LogoMark className="text-[0.95em]" />}
      <span>
        Mind<span className="text-lilac">Mom</span>
      </span>
    </span>
  );
}
