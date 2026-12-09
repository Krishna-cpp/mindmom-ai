"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useMom } from "@/components/mom/mom-context";
import { Button } from "@/components/ui/button";
import { HELPLINES } from "@/components/crisis/crisis-support";

/** Shown after "Delete my data" — her data is gone from the server and this phone. */
export default function GoodbyePage() {
  const t = useTranslations("privacy.goodbye");
  const { forget } = useMom();
  React.useEffect(() => forget(), [forget]);
  return (
    <main className="flex min-h-dvh flex-col items-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(4rem,env(safe-area-inset-top))] text-center">
      <h1 className="mt-16 font-display text-[2rem] leading-[1.15] text-ink" data-testid="goodbye">
        {t("title")}
      </h1>
      <p className="mt-3 max-w-sm text-callout text-ink-muted">{t("body")}</p>
      <p className="mt-6 max-w-sm text-callout text-ink">
        {t("help", { number: HELPLINES.teleManas.display })}
      </p>
      <div className="mt-auto w-full max-w-sm pt-10">
        <Button asChild size="xl" block variant="secondary">
          <Link href="/mom">{t("again")}</Link>
        </Button>
      </div>
    </main>
  );
}
