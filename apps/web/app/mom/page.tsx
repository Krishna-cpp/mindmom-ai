"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Home } from "@/components/mom/home";
import { useMom } from "@/components/mom/mom-context";
import { HomeSkeleton, ErrorState } from "@/components/mom/states";

const Onboarding = dynamic(() => import("@/components/mom/onboarding").then((module) => module.Onboarding), {
  loading: () => <HomeSkeleton />,
});

export default function MomEntry() {
  const { status, refresh } = useMom();
  const t = useTranslations("common.states");
  if (status === "loading") return <HomeSkeleton variant="home" label={t("loading")} />;
  if (status === "none") return <Onboarding />;
  if (status === "error") return <ErrorState onRetry={refresh} />;
  return <Home />;
}
