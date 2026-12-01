"use client";

import { Toaster as Sonner, toast } from "sonner";

/**
 * Global toaster (mounted once in app/layout.tsx). Inherits the nearest theme's tokens.
 * Usage: `import { toast } from "@/components/ui/toaster"; toast.success("Saved")`.
 * Mother side: use `toast()` / `toast.success()` with calm copy; avoid `toast.error`.
 */
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      gap={10}
      offset={16}
      toastOptions={{
        classNames: {
          toast: "!rounded-lg !border-border !bg-surface-raised !text-ink !shadow-lg !font-sans !text-subhead !px-4 !py-3.5",
          description: "!text-ink-muted",
          actionButton: "!bg-accent !text-accent-ink !rounded-pill",
          cancelButton: "!bg-surface-sunken !text-ink !rounded-pill",
        },
      }}
    />
  );
}

export { toast };
