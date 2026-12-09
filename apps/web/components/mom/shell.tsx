"use client";

import { motion, useReducedMotion } from "@/components/motion/lite";
import { BookHeart, ChevronLeft, CloudOff, HeartHandshake, MessageCircleHeart, MoreHorizontal, RefreshCw, Shield } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "@/components/ui/cn";
import { useMom } from "./mom-context";

export function MomShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useMom();
  const isEntry = pathname === "/mom";

  // Any /mom/* sub-route needs a mother; send newcomers to onboarding.
  React.useEffect(() => {
    if (status === "none" && !isEntry && !pathname.startsWith("/mom/goodbye")) router.replace("/mom");
  }, [status, isEntry, pathname, router]);

  return <div className="relative mx-auto min-h-dvh w-full max-w-[560px]">{children}</div>;
}

/** BackHome: a plain back link to /mom for sub-screens (replaces the old tab bar). */
export function BackHome({ className }: { className?: string }) {
  const t = useTranslations("mom.shell");
  return (
    <Link
      href="/mom"
      className={cn("-ml-2 inline-flex min-h-11 items-center gap-1 rounded-pill px-2 text-callout text-ink-muted hover:text-ink", className)}
    >
      <ChevronLeft aria-hidden className="size-5" />
      {t("home")}
    </Link>
  );
}

/** MoreMenu: small header menu holding the secondary screens (Saathi, Privacy). */
export function MoreMenu() {
  const t = useTranslations("mom.shell");
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const items = [
    { href: "/mom/chat", label: t("tabs.saathi"), icon: <MessageCircleHeart aria-hidden className="size-5" /> },
    { href: "/mom/privacy", label: t("tabs.you"), icon: <Shield aria-hidden className="size-5" /> },
  ];
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="mom-more"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-callout text-ink-muted transition-colors duration-150 hover:text-ink"
      >
        {t("more")}
        <MoreHorizontal aria-hidden className="size-5" />
      </button>
      {open && (
        <div
          role="menu"
          className="mm-enter absolute right-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-lg bg-surface-raised py-1 shadow-md ring-1 ring-border"
        >
          {items.map((i) => (
            <Link
              key={i.href}
              role="menuitem"
              href={i.href}
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center gap-3 px-4 text-callout text-ink hover:bg-ink/[0.04]"
            >
              <span className="text-ink-muted">{i.icon}</span>
              {i.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * HelpPill — "Talk to someone now". On every mother screen (header trailing slot).
 * A plain link to the static, offline-cached /crisis page, which raises the alert itself.
 */
export function HelpPill({ compact, className }: { compact?: boolean; className?: string }) {
  const t = useTranslations("mom.shell");
  const { motherId } = useMom();
  const href = `/crisis?from=button${motherId ? `&m=${encodeURIComponent(motherId)}` : ""}`;
  return (
    <a
      href={href}
      data-testid="help-pill"
      className={cn(
        "relative inline-flex h-9 items-center gap-1.5 rounded-pill pl-2.5 pr-3.5 text-footnote font-medium text-ink",
        "ring-1 ring-inset ring-border-strong transition-opacity duration-150 active:opacity-70",
        "before:absolute before:-inset-y-1.5 before:inset-x-0",
        className,
      )}
    >
      <HeartHandshake aria-hidden className="size-4 text-accent" strokeWidth={2} />
      <span>{compact ? t("talkShort") : t("talkNow")}</span>
    </a>
  );
}

/** Offline / pending-sync indicator (from the IndexedDB outbox). Renders nothing when all is sent. */
export function SyncIndicator() {
  const { pending, online } = useMom();
  const t = useTranslations("mom.shell");
  const reduce = useReducedMotion();
  if (online && pending === 0) return null;
  return (
    <motion.div
      role="status"
      initial={reduce ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="inline-flex h-8 items-center gap-1.5 rounded-pill bg-surface-sunken px-3 text-caption font-medium text-ink-muted"
    >
      {online ? <RefreshCw aria-hidden className="size-3.5 motion-safe:animate-spin [animation-duration:2.4s]" /> : <CloudOff aria-hidden className="size-3.5" />}
      <span>{online ? t("syncPending", { count: pending }) : pending ? t("offlinePending", { count: pending }) : t("offline")}</span>
    </motion.div>
  );
}

/** App name respecting discreet mode. */
export function useAppName() {
  const { discreet } = useMom();
  const t = useTranslations("mom.shell");
  return discreet ? t("discreetName") : "MindMom";
}

export function AppMark({ className }: { className?: string }) {
  const name = useAppName();
  const { discreet } = useMom();
  return (
    <Link href="/mom" className={cn("inline-flex min-h-11 items-center gap-2 px-3 text-subhead font-semibold text-ink", className)}>
      {discreet ? (
        <BookHeart aria-hidden className="size-[18px] text-accent" />
      ) : (
        <span aria-hidden className="size-[18px] rounded-full bg-accent" />
      )}
      {name}
    </Link>
  );
}
