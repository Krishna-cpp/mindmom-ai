"use client";

import type { AlertKind, RiskTier } from "@mindmom/shared";
import { Activity, Eye, OctagonAlert, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "../ui/cn";
import { Kbd } from "../ui/kbd";
import type { AlertStatus } from "./api";
import { KIND_TONE, TIER_TONE, shortDur } from "./format";

/* Compact, dense primitives for the console. Everything pairs colour + glyph + word. */

export function KindGlyph({ kind, className, size = 14 }: { kind: AlertKind; className?: string; size?: number }) {
  const tone = KIND_TONE[kind];
  const Icon = kind === "hard_crisis" ? OctagonAlert : kind === "elevated" ? TriangleAlert : kind === "drift" ? Activity : Eye;
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-[6px]",
        tone.bg,
        tone.text,
        kind === "hard_crisis" && "ring-1 ring-inset ring-tier-urgent/35",
        className,
      )}
      style={{ width: size + 10, height: size + 10 }}
    >
      <Icon style={{ width: size, height: size }} strokeWidth={2.2} />
    </span>
  );
}

export function KindLabel({ kind, short }: { kind: AlertKind; short?: boolean }) {
  const t = useTranslations("clinic");
  return <span className={cn("font-medium", KIND_TONE[kind].text)}>{t(short ? `kindsShort.${kind}` : `kinds.${kind}`)}</span>;
}

const STATUS_STYLE: Record<AlertStatus, string> = {
  open: "text-ink ring-border-strong/60",
  acknowledged: "text-honey-ink ring-honey-ink/25 bg-honey-soft",
  escalated: "text-accent-soft-ink ring-accent/25 bg-accent-soft",
  reviewed: "text-sage-ink ring-sage/25 bg-sage-soft",
};
const STATUS_DOT: Record<AlertStatus, string> = {
  open: "border border-ink-muted bg-transparent",
  acknowledged: "bg-honey-ink",
  escalated: "bg-accent",
  reviewed: "bg-sage-ink",
};

export function StatusPill({ status, className }: { status: AlertStatus; className?: string }) {
  const t = useTranslations("clinic");
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded-[5px] px-1.5 text-[11.5px] font-medium ring-1 ring-inset",
        STATUS_STYLE[status],
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", STATUS_DOT[status])} />
      {t(`status.${status}`)}
    </span>
  );
}

/** SLA chip: "Crisis · unreviewed 12m", overdue pulses (reduced-motion: static ring). */
export function SlaChip({
  kind,
  status,
  createdAt,
  slaDueAt,
  now,
}: {
  kind: AlertKind;
  status: AlertStatus;
  createdAt: string;
  slaDueAt: string;
  now: number;
}) {
  const t = useTranslations("clinic");
  const due = new Date(slaDueAt).getTime();
  const created = new Date(createdAt).getTime();
  const open = status === "open";
  const overdue = open && now > due;
  if (!open) {
    return (
      <span className="inline-flex h-5 items-center whitespace-nowrap rounded-[5px] px-1.5 font-mono text-[11px] text-ink-subtle ring-1 ring-inset ring-border">
        {t("sla.handled")}
      </span>
    );
  }
  const crisis = kind === "hard_crisis";
  const label = overdue
    ? t("sla.overdue", { dur: shortDur(now - due) })
    : crisis
      ? t("sla.unreviewed", { dur: shortDur(now - created) })
      : t("sla.dueIn", { dur: shortDur(due - now) });
  return (
    <span
      data-overdue={overdue || undefined}
      className={cn(
        "relative inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-[5px] px-1.5 font-mono text-[11px] font-medium ring-1 ring-inset tabular",
        overdue
          ? "bg-tier-urgent-soft text-tier-urgent ring-tier-urgent/45 motion-safe:animate-[mm-sla-pulse_1.8s_ease-in-out_infinite]"
          : crisis
            ? "bg-tier-urgent-soft text-tier-urgent ring-tier-urgent/30"
            : "text-ink-muted ring-border",
      )}
    >
      {crisis && <span className="font-sans font-semibold">{t("kindsShort.hard_crisis")} ·</span>}
      {label}
    </span>
  );
}

export function TierText({ tier, className }: { tier: RiskTier; className?: string }) {
  const t = useTranslations("clinic");
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-medium", TIER_TONE[tier], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {t(`tiers.${tier}`)}
    </span>
  );
}

/** Compact console button (28/32px). The shared <Button> is tuned for touch; this is for dense toolbars. */
export const CButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
    size?: "xs" | "sm" | "md";
    icon?: React.ReactNode;
    kbd?: string;
    loading?: boolean;
  }
>(function CButton({ variant = "secondary", size = "sm", icon, kbd, loading, className, children, disabled, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] font-medium transition-[background-color,color,box-shadow,transform] duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:scale-[0.98] motion-reduce:active:scale-100",
        "disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-3.5 [&_svg]:shrink-0",
        size === "xs" && "h-6 px-2 text-[12px]",
        size === "sm" && "h-7 px-2.5 text-[12.5px]",
        size === "md" && "h-8 px-3 text-[13px]",
        variant === "primary" && "bg-accent text-accent-ink hover:bg-accent-hover",
        variant === "secondary" && "bg-surface-raised text-ink ring-1 ring-inset ring-border hover:bg-[#262630] hover:ring-border-strong/60",
        variant === "outline" && "text-ink ring-1 ring-inset ring-border hover:bg-ink/[0.05]",
        variant === "ghost" && "text-ink-muted hover:bg-ink/[0.06] hover:text-ink",
        variant === "danger" && "bg-tier-urgent-soft text-tier-urgent ring-1 ring-inset ring-tier-urgent/35 hover:bg-tier-urgent/20",
        className,
      )}
      {...props}
    >
      {loading ? <span className="size-3 animate-spin rounded-full border-[1.5px] border-current border-t-transparent" /> : icon}
      {children}
      {kbd && <Kbd className="ml-0.5 h-4 min-w-4 px-1 text-[10px]">{kbd}</Kbd>}
    </button>
  );
});

/** Section panel with a quiet header row. */
export function Panel({
  title,
  eyebrow,
  actions,
  children,
  className,
  bodyClassName,
  id,
}: {
  title?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("rounded-[10px] bg-surface ring-1 ring-border", className)}>
      {(title || actions) && (
        <header className="flex min-h-10 items-center gap-3 border-b border-border px-4">
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            {title && <h2 className="truncate text-[13px] font-semibold text-ink">{title}</h2>}
            {eyebrow && <span className="truncate text-[12px] text-ink-subtle">{eyebrow}</span>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </header>
      )}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Small uppercase label used in stat blocks. */
export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("text-[11px] font-medium uppercase tracking-[0.07em] text-ink-subtle", className)}>{children}</div>;
}

/** Calm error block with retry. */
export function ErrorBlock({ title, detail, onRetry }: { title: string; detail?: string; onRetry?: () => void }) {
  const t = useTranslations("clinic");
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-[10px] bg-surface p-4 ring-1 ring-border">
      <p className="text-[13px] font-medium text-ink">{title}</p>
      {detail && <p className="font-mono text-[12px] text-ink-subtle">{detail}</p>}
      {onRetry && (
        <CButton size="xs" onClick={onRetry}>
          {t("states.retry")}
        </CButton>
      )}
    </div>
  );
}

/** Does this keyboard event come from a text field (where single-key shortcuts must not fire)? */
export function isTypingTarget(e: KeyboardEvent) {
  const el = e.target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}
