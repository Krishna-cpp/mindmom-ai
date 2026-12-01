"use client";

import { ChevronLeft, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";
import { HelpPill } from "./shell";

/** Header for full-screen flows (check-in, EPDS): close or back · centre slot · help pill. */
export function FlowHeader({ onBack, center }: { onBack?: () => void; center?: React.ReactNode }) {
  const t = useTranslations("common.actions");
  const btn = "grid size-11 place-items-center rounded-pill text-ink transition active:scale-95 hover:bg-ink/5";
  return (
    <div className="sticky top-0 z-30 bg-bg/80 pt-safe backdrop-blur-xl">
      <div className="relative flex h-[52px] items-center justify-between px-2">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label={t("back")} className={btn}>
            <ChevronLeft className="size-6" />
          </button>
        ) : (
          <Link href="/mom" aria-label={t("close")} className={btn}>
            <X className="size-6" />
          </Link>
        )}
        <div className="pointer-events-none absolute inset-x-20 flex justify-center">{center}</div>
        <div className="pr-2">
          <HelpPill compact />
        </div>
      </div>
    </div>
  );
}
