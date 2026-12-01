import * as React from "react";
import { cn } from "../ui/cn";

/** Logo mark — a small orb with a crescent "embrace". Inherits size from font-size (1em) unless `size` is set. */
export function LogoMark({ size, className }: { size?: number; className?: string }) {
  const id = React.useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 64 64"
      width={size ?? "1em"}
      height={size ?? "1em"}
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <defs>
        <radialGradient id={`g${id}`} cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#FFF1E6" />
          <stop offset="0.35" stopColor="#F2B59B" />
          <stop offset="0.75" stopColor="#D9785A" />
          <stop offset="1" stopColor="#9C7FB6" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill={`url(#g${id})`} />
      <path d="M14 36c3 9 10 14 18 14s15-5 18-14" fill="none" stroke="#2A1B2E" strokeOpacity=".55" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** Wordmark — serif "MindMom" with the mark. */
export function Logo({ className, showMark = true }: { className?: string; showMark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-[1.6rem] leading-none tracking-[-0.02em] text-ink", className)}>
      {showMark && <LogoMark className="text-[0.95em]" />}
      <span>
        Mind<span className="italic">Mom</span>
      </span>
    </span>
  );
}
