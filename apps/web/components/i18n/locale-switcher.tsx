"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import * as React from "react";
import { setLocale } from "@/i18n/actions";
import { localeLabels, locales, type Locale } from "@/i18n/config";
import { SegmentedControl } from "../ui/segmented-control";

/**
 * LocaleSwitcher — EN / हि / ಕ segmented control. Writes the NEXT_LOCALE cookie (server action)
 * and refreshes server components. `variant="full"` shows native names (onboarding).
 */
export function LocaleSwitcher({ variant = "short", className }: { variant?: "short" | "full"; className?: string }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("common.language");
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [value, setValue] = React.useState<Locale>(locale);
  React.useEffect(() => setValue(locale), [locale]);

  return (
    <div className={className}>
      <SegmentedControl
        aria-label={t("label")}
        size={variant === "short" ? "sm" : "lg"}
        block={variant === "full"}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          startTransition(async () => {
            await setLocale(next);
            router.refresh();
          });
        }}
        options={locales.map((l) => ({
          value: l,
          label: (
            <span lang={l} className={pending && value === l ? "opacity-60" : undefined}>
              {variant === "short" ? localeLabels[l].short : localeLabels[l].native}
            </span>
          ),
          ariaLabel: localeLabels[l].english,
        }))}
      />
      {locale !== "en" && <p className="mt-1 text-xs text-ink-muted">{t("unvalidated")}</p>}
    </div>
  );
}
