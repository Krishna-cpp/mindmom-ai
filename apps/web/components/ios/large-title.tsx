import * as React from "react";
import { cn } from "../ui/cn";

/**
 * LargeTitleHeader: a static page header (title + optional subtitle, leading/trailing actions).
 * Redesign: no scroll-linked collapse or transforms. `scrollContainer` is accepted for API compatibility.
 */
export function LargeTitleHeader({
  title,
  subtitle,
  leading,
  trailing,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  scrollContainer?: React.RefObject<HTMLElement | null>;
  className?: string;
}) {
  return (
    <header className={cn("px-5 pb-3 pt-safe", className)}>
      {(leading || trailing) && (
        <div className="flex h-12 items-center justify-between gap-2">
          <div className="flex min-w-11 items-center">{leading}</div>
          <div className="flex min-w-11 items-center justify-end gap-1">{trailing}</div>
        </div>
      )}
      <h1 className="font-display text-[2rem] leading-tight tracking-[-0.01em] text-ink">{title}</h1>
      {subtitle && <p className="mt-1 text-subhead text-ink-muted">{subtitle}</p>}
    </header>
  );
}
