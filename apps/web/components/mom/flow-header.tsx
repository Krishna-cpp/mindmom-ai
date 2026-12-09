"use client";

import { ChevronLeft, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";

/** Back navigation and progress for the check-in flows. */
export function FlowHeader({ onBack, center }: { onBack?: () => void; center?: React.ReactNode }) {
  const t = useTranslations("common.actions");
  const btn = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-pill px-2 text-sm text-ink motion-safe:transition-colors hover:bg-ink/5";
  return (
    <header className="flex min-h-12 items-center justify-between gap-3 border-b border-border pb-2">
      {onBack ? (
        <button type="button" onClick={onBack} className={btn}>
          <ChevronLeft aria-hidden className="size-5" /> {t("back")}
        </button>
      ) : (
        <Link href="/mom" className={btn}>
          <X aria-hidden className="size-5" /> {t("close")}
        </Link>
      )}
      {center}
    </header>
  );
}
