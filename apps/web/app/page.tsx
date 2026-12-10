import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PopLanding } from "@/components/landing/pop-landing";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cine.meta");
  return { title: t("title"), description: t("description") };
}

export default function LandingPage() {
  return <PopLanding />;
}
