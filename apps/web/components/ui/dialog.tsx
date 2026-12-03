"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { X } from "lucide-react";
import * as React from "react";
import { spring } from "../motion/tokens";
import { PortalTheme } from "../theme";
import { cn } from "./cn";

/**
 * Dialog — centred modal (Radix: focus trap, Esc, aria) with a spring scale-in.
 * Controlled: <Dialog open={o} onOpenChange={setO} title="…" description="…">…</Dialog>
 * Or uncontrolled with `trigger={<Button>Open</Button>}`.
 * For mobile-first flows on the mother side prefer <Sheet side="bottom" />.
 */
export function Dialog({
  open: openProp,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  footer,
  hideClose,
  className,
  size = "md",
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  hideClose?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const [inner, setInner] = React.useState(false);
  const open = openProp ?? inner;
  const setOpen = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
  };
  const reduce = useReducedMotion();
  const max = size === "sm" ? "max-w-sm" : size === "lg" ? "max-w-2xl" : "max-w-lg";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      {trigger && <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>}
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <PortalTheme>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-overlay backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </DialogPrimitive.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
              <DialogPrimitive.Content asChild forceMount>
                <motion.div
                  className={cn(
                    "pointer-events-auto relative w-full rounded-2xl bg-surface-raised p-6 text-ink shadow-lg ring-1 ring-border/60 sm:p-8",
                    max,
                    className,
                  )}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
                  transition={reduce ? { duration: 0.01 } : spring.sheet}
                >
                  <DialogPrimitive.Title className="pr-10 font-display text-title-1">{title}</DialogPrimitive.Title>
                  {description ? (
                    <DialogPrimitive.Description className="mt-2 text-subhead text-ink-muted">
                      {description}
                    </DialogPrimitive.Description>
                  ) : (
                    <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
                  )}
                  {children && <div className="mt-5">{children}</div>}
                  {footer && <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{footer}</div>}
                  {!hideClose && (
                    <DialogPrimitive.Close
                      aria-label="Close"
                      className="absolute right-3 top-3 grid size-11 place-items-center rounded-pill text-ink-muted transition hover:bg-ink/5 hover:text-ink active:scale-95"
                    >
                      <X className="size-5" />
                    </DialogPrimitive.Close>
                  )}
                </motion.div>
              </DialogPrimitive.Content>
            </div>
            </PortalTheme>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

export const DialogClose = DialogPrimitive.Close;
