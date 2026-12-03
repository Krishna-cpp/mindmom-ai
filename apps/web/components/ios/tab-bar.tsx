"use client";

import { motion, useReducedMotion } from "@/components/motion/lite";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import { spring } from "../motion/tokens";
import { cn } from "../ui/cn";

export interface TabBarItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  /** optional filled icon for the active state */
  activeIcon?: React.ReactNode;
  badge?: number | boolean;
}

/**
 * TabBar — iOS bottom navigation (frosted, safe-area aware, 4–5 items).
 * Active tab is derived from `usePathname()` (longest prefix match) unless `activeHref` is given.
 * Render it once in the /mom layout; give page content `pb-28` so nothing hides under it.
 * `position="absolute"` for use inside <PhoneFrame>.
 */
export function TabBar({
  items,
  activeHref,
  position = "fixed",
  className,
}: {
  items: TabBarItem[];
  activeHref?: string;
  position?: "fixed" | "absolute";
  className?: string;
}) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const current =
    activeHref ??
    [...items].sort((a, b) => b.href.length - a.href.length).find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
      ?.href;

  return (
    <nav
      aria-label="Main"
      className={cn(
        position,
        "inset-x-0 bottom-0 z-40 border-t border-border/60 bg-bg/80 pb-safe backdrop-blur-2xl backdrop-saturate-150",
        position === "absolute" && "!pb-7",
        className,
      )}
    >
      <ul className="mx-auto flex max-w-xl items-stretch justify-around px-2 pt-1.5">
        {items.map((item) => {
          const active = item.href === current;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative mx-auto flex min-h-[52px] max-w-24 flex-col items-center justify-center gap-1 rounded-md",
                  "text-[11px] font-medium tracking-[0.01em] transition-colors duration-200",
                  "active:scale-[0.94] motion-reduce:active:scale-100 transition-transform",
                  active ? "text-accent" : "text-ink-muted hover:text-ink",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tabbar-active"
                    transition={reduce ? { duration: 0 } : spring.snappy}
                    className="absolute top-0.5 h-8 w-14 rounded-pill bg-accent-soft clinic:bg-accent-soft"
                    aria-hidden
                  />
                )}
                <span className="relative grid h-8 w-14 place-items-center [&_svg]:size-[22px]">
                  {active && item.activeIcon ? item.activeIcon : item.icon}
                  {item.badge ? (
                    <span className="absolute right-2.5 top-0.5 min-w-2 rounded-pill bg-accent px-1 text-[10px] leading-4 text-accent-ink">
                      {typeof item.badge === "number" ? item.badge : ""}
                    </span>
                  ) : null}
                </span>
                <span className="relative">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
