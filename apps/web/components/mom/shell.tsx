"use client";

import { motion, useReducedMotion } from "@/components/motion/lite";
import { BookHeart, CloudOff, HeartHandshake, MessageCircleHeart, RefreshCw, Shield, Sun, Waves } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { TabBar } from "@/components/ios/tab-bar";
import { cn } from "@/components/ui/cn";
import { useMom } from "./mom-context";

/** Routes that are full-screen flows (no tab bar). */
const FLOW = ["/mom/checkin", "/mom/epds", "/mom/goodbye"];

export function MomShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useMom();
  const t = useTranslations("mom.shell");
  const isFlow = FLOW.some((p) => pathname.startsWith(p));
  const isEntry = pathname === "/mom";

  // Any /mom/* sub-route needs a mother; send newcomers to onboarding.
  React.useEffect(() => {
    if (status === "none" && !isEntry && !pathname.startsWith("/mom/goodbye")) router.replace("/mom");
  }, [status, isEntry, pathname, router]);

  const showTabs = status === "ready" && !isFlow;

  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[560px]">
      {children}
      {showTabs && (
        <TabBar
          items={[
            { href: "/mom", label: t("tabs.today"), icon: <Sun strokeWidth={1.75} /> },
            { href: "/mom/weeks", label: t("tabs.weeks"), icon: <Waves strokeWidth={1.75} /> },
            { href: "/mom/chat", label: t("tabs.saathi"), icon: <MessageCircleHeart strokeWidth={1.75} /> },
            { href: "/mom/privacy", label: t("tabs.you"), icon: <Shield strokeWidth={1.75} /> },
          ]}
        />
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
        "relative inline-flex h-9 items-center gap-1.5 rounded-pill bg-lilac-soft pl-2.5 pr-3.5 text-footnote font-semibold text-lilac-ink",
        "ring-1 ring-inset ring-lilac/25 transition-transform duration-200 ease-spring active:scale-[0.96] motion-reduce:active:scale-100",
        "before:absolute before:-inset-y-1.5 before:inset-x-0",
        className,
      )}
    >
      <HeartHandshake aria-hidden className="size-4" strokeWidth={2} />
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
      className="inline-flex h-8 items-center gap-1.5 rounded-pill bg-honey-soft px-3 text-caption font-medium text-honey-ink"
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
        <span aria-hidden className="size-[18px] rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--mm-orb-1),var(--mm-orb-2)_55%,var(--mm-orb-3))]" />
      )}
      {name}
    </Link>
  );
}
