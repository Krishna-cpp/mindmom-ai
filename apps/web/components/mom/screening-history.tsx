"use client";

import { useFormatter, useTranslations } from "next-intl";
import { GlassCard, MonoLabel } from "@/components/team/primitives";

export function ScreeningHistory({ lastEpdsAt }: { lastEpdsAt?: string | null }) {
  const t = useTranslations("mom.trends");
  const format = useFormatter();

  return (
    <GlassCard as="section" className="relative mt-3 !p-4 sm:!p-6">
      <MonoLabel as="h2">{t("screeningHistory")}</MonoLabel>
      {lastEpdsAt ? (
        <ul className="mt-2 text-ink">
          <li><time dateTime={lastEpdsAt}>{format.dateTime(new Date(lastEpdsAt), { dateStyle: "long" })}</time></li>
        </ul>
      ) : <p className="mt-2 text-callout text-ink-muted">{t("noScreenings")}</p>}
    </GlassCard>
  );
}
