import * as React from "react";
import { cn } from "./cn";

/** Keyboard key hint. `<Kbd>⌘</Kbd><Kbd>K</Kbd>` */
export function Kbd({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] px-1.5 font-mono text-[11px] font-medium leading-none",
        "bg-surface-sunken text-ink-muted shadow-[inset_0_-1px_0_var(--mm-border)] ring-1 ring-border",
        className,
      )}
      {...props}
    />
  );
}
