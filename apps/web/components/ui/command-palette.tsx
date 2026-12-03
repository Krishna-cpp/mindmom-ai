"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { CornerDownLeft, Search } from "lucide-react";
import * as React from "react";
import { PortalTheme } from "../theme";
import { cn } from "./cn";
import { Kbd } from "./kbd";

export interface CommandItem {
  id: string;
  label: string;
  /** secondary text on the right/below */
  hint?: string;
  icon?: React.ReactNode;
  /** e.g. ["G", "Q"] */
  shortcut?: string[];
  keywords?: string[];
  onSelect: () => void;
}
export interface CommandGroup {
  heading: string;
  items: CommandItem[];
}

/**
 * CommandPalette — ⌘K / Ctrl+K palette (cmdk) for the clinic console. Linear-style.
 *
 * const [open, setOpen] = useCommandPalette();   // binds ⌘K / Ctrl+K
 * <CommandPalette open={open} onOpenChange={setOpen} groups={[{ heading: "Jump to", items: [...] }]} />
 */
export function CommandPalette({
  open,
  onOpenChange,
  groups,
  placeholder = "Search or jump to…",
  emptyText = "No results",
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: CommandGroup[];
  placeholder?: string;
  emptyText?: string;
  footer?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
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
                  transition={{ duration: 0.15 }}
                />
              </DialogPrimitive.Overlay>
              <DialogPrimitive.Content asChild forceMount aria-describedby={undefined}>
                <motion.div
                  className="fixed left-1/2 top-[14vh] z-50 w-[calc(100%-2rem)] max-w-[640px] -translate-x-1/2 overflow-hidden rounded-xl bg-surface-raised text-ink shadow-lg ring-1 ring-border"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
                  <Command loop className="flex flex-col">
                    <div className="flex items-center gap-3 border-b border-border px-4">
                      <Search aria-hidden className="size-4 text-ink-subtle" />
                      <Command.Input
                        autoFocus
                        placeholder={placeholder}
                        className="h-14 flex-1 bg-transparent text-callout text-ink outline-none placeholder:text-ink-subtle"
                      />
                      <Kbd>Esc</Kbd>
                    </div>
                    <Command.List className="max-h-[min(60vh,420px)] overflow-y-auto overscroll-contain p-2" data-lenis-prevent>
                      <Command.Empty className="px-3 py-10 text-center text-subhead text-ink-muted">
                        {emptyText}
                      </Command.Empty>
                      {groups.map((g) => (
                        <Command.Group
                          key={g.heading}
                          heading={g.heading}
                          className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-ink-subtle"
                        >
                          {g.items.map((item) => (
                            <Command.Item
                              key={item.id}
                              value={`${item.label} ${item.hint ?? ""}`}
                              keywords={item.keywords}
                              onSelect={() => {
                                item.onSelect();
                                onOpenChange(false);
                              }}
                              className={cn(
                                "group flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 text-subhead text-ink-muted",
                                "data-[selected=true]:bg-ink/[0.06] data-[selected=true]:text-ink",
                              )}
                            >
                              {item.icon && <span className="text-ink-subtle [&_svg]:size-4">{item.icon}</span>}
                              <span className="flex-1 truncate text-ink">{item.label}</span>
                              {item.hint && <span className="truncate text-footnote text-ink-subtle">{item.hint}</span>}
                              {item.shortcut && (
                                <span className="flex gap-1">
                                  {item.shortcut.map((k) => (
                                    <Kbd key={k}>{k}</Kbd>
                                  ))}
                                </span>
                              )}
                              <CornerDownLeft
                                aria-hidden
                                className="hidden size-3.5 text-ink-subtle group-data-[selected=true]:block"
                              />
                            </Command.Item>
                          ))}
                        </Command.Group>
                      ))}
                    </Command.List>
                    {footer && <div className="border-t border-border px-4 py-2.5 text-footnote text-ink-subtle">{footer}</div>}
                  </Command>
                </motion.div>
              </DialogPrimitive.Content>
            </PortalTheme>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

/** Binds ⌘K / Ctrl+K to toggle. Returns [open, setOpen]. */
export function useCommandPalette() {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return [open, setOpen] as const;
}
