"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "@/components/motion/lite";
import { X } from "lucide-react";
import * as React from "react";
import { spring } from "../motion/tokens";
import { PortalTheme } from "../theme";
import { cn } from "../ui/cn";

/**
 * Sheet — iOS-style modal sheet.
 *   side="bottom" (default): bottom sheet with grabber; drag down to dismiss
 *     (closes when dragged > 25% of its height or flicked > 600px/s).
 *   side="right": side panel (clinic detail drawers), no drag.
 *
 * <Sheet open={open} onOpenChange={setOpen} title="Support" description="…">…</Sheet>
 * `trigger` makes it uncontrolled. `footer` sticks to the bottom (safe-area aware).
 * `hideTitle` keeps the title for screen readers only (for custom headers).
 */
export function Sheet({
  open: openProp,
  onOpenChange,
  trigger,
  side = "bottom",
  title,
  description,
  hideTitle,
  children,
  footer,
  className,
  dismissible = true,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  side?: "bottom" | "right";
  title: React.ReactNode;
  description?: React.ReactNode;
  hideTitle?: boolean;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  /** false = no drag/escape/overlay dismissal (e.g. mid-crisis flows must be closed explicitly) */
  dismissible?: boolean;
}) {
  const [inner, setInner] = React.useState(false);
  const open = openProp ?? inner;
  const setOpen = React.useCallback(
    (v: boolean) => {
      setInner(v);
      onOpenChange?.(v);
    },
    [onOpenChange],
  );
  const reduce = useReducedMotion();
  const dragControls = useDragControls();
  const panelRef = React.useRef<HTMLDivElement>(null);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const h = panelRef.current?.offsetHeight ?? 600;
    if (info.offset.y > h * 0.25 || info.velocity.y > 600) setOpen(false);
  };

  const bottom = side === "bottom";
  const hidden = bottom ? { y: "100%" } : { x: "100%" };
  const shown = bottom ? { y: 0 } : { x: 0 };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => (dismissible || v ? setOpen(v) : undefined)}>
      {trigger && <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>}
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <PortalTheme>
              <DialogPrimitive.Overlay asChild forceMount>
                <motion.div
                  className="fixed inset-0 z-50 bg-overlay"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0.01 : 0.28 }}
                />
              </DialogPrimitive.Overlay>
              <DialogPrimitive.Content
                asChild
                forceMount
                onEscapeKeyDown={(e) => !dismissible && e.preventDefault()}
                onPointerDownOutside={(e) => !dismissible && e.preventDefault()}
              >
                <motion.div
                  ref={panelRef}
                  className={cn(
                    "fixed z-50 flex flex-col bg-surface-raised text-ink shadow-lg outline-none",
                    bottom
                      ? "inset-x-0 bottom-0 mx-auto max-h-[92dvh] w-full max-w-xl rounded-t-2xl ring-1 ring-border/60"
                      : "inset-y-0 right-0 h-dvh w-full max-w-md ring-1 ring-border sm:rounded-l-2xl",
                    className,
                  )}
                  initial={reduce ? { opacity: 0 } : hidden}
                  animate={reduce ? { opacity: 1 } : shown}
                  exit={reduce ? { opacity: 0 } : hidden}
                  transition={reduce ? { duration: 0.01 } : spring.sheet}
                  drag={bottom && dismissible && !reduce ? "y" : false}
                  dragControls={dragControls}
                  dragListener={false}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0.04, bottom: 0.9 }}
                  onDragEnd={onDragEnd}
                >
                  {bottom && (
                    <div
                      className="flex h-7 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
                      onPointerDown={(e) => dismissible && dragControls.start(e)}
                      aria-hidden
                    >
                      <span className="h-[5px] w-10 rounded-pill bg-ink/20" />
                    </div>
                  )}
                  <div
                    className={cn("shrink-0 px-6", bottom ? "pb-2 pt-1" : "pb-2 pt-6", hideTitle && "sr-only")}
                    onPointerDown={(e) => bottom && dismissible && dragControls.start(e)}
                  >
                    <DialogPrimitive.Title className="pr-10 font-display text-title-1">{title}</DialogPrimitive.Title>
                    {description ? (
                      <DialogPrimitive.Description className="mt-1.5 text-subhead text-ink-muted">
                        {description}
                      </DialogPrimitive.Description>
                    ) : (
                      <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
                    )}
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6 pt-3" data-lenis-prevent>
                    {children}
                  </div>
                  {footer && <div className="pb-safe shrink-0 border-t border-border/70 px-6 pt-4">{footer}</div>}
                  {dismissible && (
                    <DialogPrimitive.Close
                      aria-label="Close"
                      className={cn(
                        "absolute right-3 grid size-11 place-items-center rounded-pill text-ink-muted transition hover:bg-ink/5 hover:text-ink active:scale-95",
                        bottom ? "top-5" : "top-4",
                      )}
                    >
                      <X className="size-5" />
                    </DialogPrimitive.Close>
                  )}
                </motion.div>
              </DialogPrimitive.Content>
            </PortalTheme>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

/** Alias: <BottomSheet> is <Sheet side="bottom">. */
export function BottomSheet(props: Omit<React.ComponentProps<typeof Sheet>, "side">) {
  return <Sheet {...props} side="bottom" />;
}

export const SheetClose = DialogPrimitive.Close;
