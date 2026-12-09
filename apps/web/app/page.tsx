import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CinematicLanding } from "@/components/landing/cinematic-landing";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cine.meta");
  return { title: t("title"), description: t("description") };
}

export default function LandingPage() {
  return <CinematicLanding />;
}
