"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import * as React from "react";
import { cn } from "../ui/cn";

/**
 * LargeTitleHeader — iOS large title that collapses into a compact, blurred nav bar on scroll.
 *
 * <LargeTitleHeader title="Today" subtitle="Week 6 with Aarav" leading={<BackButton/>} trailing={<Avatar/>} />
 * Place it at the top of the scrolling content. By default it tracks window scroll; pass
 * `scrollContainer` (a ref to an overflow element — e.g. inside <PhoneFrame>) to track that instead.
 */
export function LargeTitleHeader({
  title,
  subtitle,
  leading,
  trailing,
  scrollContainer,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  scrollContainer?: React.RefObject<HTMLElement | null>;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll(scrollContainer ? { container: scrollContainer as React.RefObject<HTMLElement> } : undefined);
  const largeOpacity = useTransform(scrollY, [0, 44], [1, 0]);
  const largeScale = useTransform(scrollY, [-120, 0], [1.08, 1]);
  const largeY = useTransform(scrollY, [0, 60], [0, -10]);
  const [compact, setCompact] = React.useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setCompact(v > 46));

  return (
    <>
      <div
        className={cn(
          "sticky top-0 z-30 -mb-px flex h-[52px] items-center justify-between gap-2 px-2 pt-safe transition-[background-color,box-shadow,backdrop-filter] duration-300",
          compact
            ? "bg-bg/75 shadow-[0_0.5px_0_var(--mm-border)] backdrop-blur-xl backdrop-saturate-150"
            : "bg-transparent",
          className,
        )}
      >
        <div className="flex min-w-11 items-center">{leading}</div>
        <motion.p
          aria-hidden={!compact}
          className="pointer-events-none absolute inset-x-16 truncate text-center text-headline font-semibold"
          initial={false}
          animate={{ opacity: compact ? 1 : 0, y: compact || reduce ? 0 : 4 }}
          transition={{ duration: 0.2 }}
        >
          {title}
        </motion.p>
        <div className="flex min-w-11 items-center justify-end gap-1">{trailing}</div>
      </div>
      <motion.header
        className="origin-left px-5 pb-3 pt-1"
        style={reduce ? undefined : { opacity: largeOpacity, scale: largeScale, y: largeY }}
      >
        <h1 className="font-display text-[2.5rem] leading-[1.05] tracking-[-0.02em] text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-subhead text-ink-muted">{subtitle}</p>}
      </motion.header>
    </>
  );
}
