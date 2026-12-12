"use client";

import { motion, useReducedMotion } from "@/components/motion/lite";
import { ChevronLeft, CloudOff, HeartHandshake, RefreshCw } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "@/components/ui/cn";
import { Dock } from "@/components/team/dock";
import { useMom } from "./mom-context";
import { applyAccessibility, readSettings } from "./settings-store";

const MotherAtmosphere = dynamic(() => import("@/components/three/MotherAtmosphere"), { ssr: false });

export function MomShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, motherId } = useMom();
  const isEntry = pathname === "/mom";

  React.useEffect(() => {
    applyAccessibility(readSettings());
    return () => applyAccessibility({ largerText: false, reduceMotion: false });
  }, []);

  // Motion system on (globals.css "Motion system"), unless the OS asks for reduced motion. Gated per container via
  // data-mm-motion, so staff surfaces never animate even after client navigation.
  React.useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("mm-motion");
  }, []);

  // Any /mom/* sub-route needs a mother; send newcomers to onboarding.
  React.useEffect(() => {
    if (status === "none" && !isEntry && !pathname.startsWith("/mom/goodbye")) router.replace("/mom");
  }, [status, isEntry, pathname, router]);

  // Home and the companion get a real desktop layout; the focused flows (check-in, EPDS, …) stay a readable column.
  const wide = pathname === "/mom" || pathname.startsWith("/mom/companion");
  return (
    <>
      {status === "ready" && isEntry && <MotherAtmosphere />}
      {status === "ready" && <Dock role="mother" motherId={motherId} />}
      <div data-mm-motion className={cn(
        "relative mx-auto min-h-dvh w-full",
        wide ? "max-w-[1240px]" : "max-w-[560px]",
        status === "ready" && "pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-6 sm:pt-20 xl:pt-10",
        status === "ready" && wide && "xl:ml-[max(10rem,calc((100%-1240px)/2))] xl:mr-auto xl:w-[calc(100%-11rem)]",
      )}>
        {children}
      </div>
    </>
  );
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
        "ring-1 ring-inset ring-border-strong active:opacity-70",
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
