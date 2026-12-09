"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import Link from "next/link";
import { DisplayTitle, GlassPanel, MonoLabel } from "@/components/cinematic/glass";
import { Button } from "@/components/ui/button";
import { bloomCount, rememberGardenDays } from "@/lib/services/garden";
import type { MotherView } from "@/lib/services/mother";
import { DawnBackdrop } from "./dawn-backdrop";
import { GardenArt } from "./garden-art";
import { dayKey } from "./trend-data";

export function Garden({ mother }: { mother: MotherView }) {
  const t = useTranslations("mom.garden");
  const days = mother.days;
  const [blooms, setBlooms] = useState(0);

  useEffect(() => {
    const count = () => {
      const checkIns = rememberGardenDays(mother.id, days.map(({ at }) => dayKey(new Date(at))));
      setBlooms(bloomCount(checkIns, mother.id));
    };
    count();
    window.addEventListener("storage", count);
    return () => window.removeEventListener("storage", count);
  }, [mother.id, days]);

  return (
    <main className="relative px-4 py-5 sm:px-0">
      <DawnBackdrop />
      <GlassPanel className="relative !p-4 sm:!p-6">
        <DisplayTitle size="lg" lead={t("title")} />
        <p className="mt-3 text-callout text-ink-muted">{t("body")}</p>
        <div className="mt-4"><GardenArt blooms={blooms} label={t("scene")} /></div>
        {blooms > 60 && <MonoLabel as="p" className="mt-3 text-ink-muted">{t("more")}</MonoLabel>}
        <Button asChild variant="outline" className="mt-4"><Link href="/mom/wellness">{t("wellness")}</Link></Button>
      </GlassPanel>
    </main>
  );
}
