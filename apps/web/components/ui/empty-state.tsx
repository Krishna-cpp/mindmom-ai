import * as React from "react";
import { cn } from "./cn";

/**
 * EmptyState — calm "nothing here yet" block.
 * `visual`: pass <OrbFallback size={96} /> on mother screens, or a lucide icon on clinic screens.
 */
export function EmptyState({
  visual,
  title,
  description,
  action,
  className,
}: {
  visual?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      {visual && <div className="mb-6 text-ink-subtle [&>svg]:size-10">{visual}</div>}
      <h3 className="font-display text-title-1 text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-subhead text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
