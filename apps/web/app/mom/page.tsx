"use client";

import { useTranslations } from "next-intl";
import { Home } from "@/components/mom/home";
import { useMom } from "@/components/mom/mom-context";
import { Onboarding } from "@/components/mom/onboarding";
import { HomeSkeleton, ErrorState } from "@/components/mom/states";

export default function MomEntry() {
  const { status, refresh } = useMom();
  const t = useTranslations("common.states");
  if (status === "loading") return <HomeSkeleton label={t("loading")} />;
  if (status === "none") return <Onboarding />;
  if (status === "error") return <ErrorState onRetry={refresh} />;
  return <Home />;
}
