"use client";

import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { ChevronDown, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "./cn";
import { Switch } from "./switch";

export interface ConsentDetail {
  /** What data is used — plain words */
  what: React.ReactNode;
  /** Why it is used */
  why: React.ReactNode;
  /** Who can see it */
  who: React.ReactNode;
  /** How long it is kept */
  howLong: React.ReactNode;
}

/**
 * ToggleRow — a labelled switch row with an expandable "What / Why / Who sees it / How long" panel.
 * Built for granular consent (each data use = its own row), but works for any setting.
 *
 * <ToggleRow
 *   icon={<Mic />} title="Voice check-ins" description="Analyse how I sound, on this phone only"
 *   checked={v} onCheckedChange={setV}
 *   details={{ what: "…", why: "…", who: "…", howLong: "…" }}
 * />
 * `locked` shows a lock and disables the switch (for essential, always-on items — explain why in details).
 * Labels come from the `consent` i18n namespace.
 */
export function ToggleRow({
  title,
  description,
  icon,
  checked,
  onCheckedChange,
  details,
  locked,
  defaultExpanded = false,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  details?: ConsentDetail;
  locked?: boolean;
  defaultExpanded?: boolean;
  className?: string;
}) {
  const t = useTranslations("consent");
  const tc = useTranslations("common.actions");
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const reduce = useReducedMotion();
  const id = React.useId();
  const labelId = `${id}-label`;
  const descId = `${id}-desc`;
  const panelId = `${id}-panel`;

  const rows: [string, React.ReactNode][] = details
    ? [
        [t("what"), details.what],
        [t("why"), details.why],
        [t("who"), details.who],
        [t("howLong"), details.howLong],
      ]
    : [];

  return (
    <div className={cn("rounded-lg bg-surface-raised ring-1 ring-border/70 clinic:bg-surface", className)}>
      <div className="flex items-start gap-4 p-4 sm:p-5">
        {icon && (
          <div className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-md bg-accent-soft text-accent-soft-ink [&_svg]:size-5">
            {icon}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p id={labelId} className="text-headline font-semibold leading-snug">
            {title}
          </p>
          {description && (
            <p id={descId} className="mt-0.5 text-subhead text-ink-muted">
              {description}
            </p>
          )}
          {details && (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => setExpanded((e) => !e)}
              className="-ml-2 mt-1.5 inline-flex min-h-11 items-center gap-1 rounded-pill px-2 text-subhead font-medium text-accent hover:underline clinic:text-accent"
            >
              {expanded ? tc("showLess") : `${t("what")} · ${t("why")} · ${t("who")} · ${t("howLong")}`}
              <ChevronDown
                aria-hidden
                className={cn("size-4 transition-transform duration-300 ease-out", expanded && "rotate-180")}
              />
            </button>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-1">
          {locked && <Lock aria-hidden className="size-4 text-ink-subtle" />}
          <Switch
            checked={checked}
            onCheckedChange={onCheckedChange}
            disabled={locked}
            aria-labelledby={labelId}
            aria-describedby={description ? descId : undefined}
          />
        </div>
      </div>
      <AnimatePresence initial={false}>
        {details && expanded && (
          <motion.div
            id={panelId}
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <dl className="mx-4 mb-4 grid gap-px overflow-hidden rounded-md bg-border/70 sm:mx-5 sm:mb-5">
              {rows.map(([label, value]) => (
                <div key={label} className="grid gap-1 bg-surface-sunken px-4 py-3 sm:grid-cols-[8.5rem_1fr] sm:gap-4">
                  <dt className="text-footnote font-semibold uppercase tracking-[0.06em] text-ink-muted">{label}</dt>
                  <dd className="text-subhead text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
