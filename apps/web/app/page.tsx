import { ClinicSection } from "@/components/landing/clinic-section";
import { CtaSection, LandingFooter } from "@/components/landing/cta-footer";
import { Hero } from "@/components/landing/hero";
import { LandingMotion } from "@/components/landing/landing-motion";
import { LandingNav } from "@/components/landing/nav";
import { AshaSection, BetweenSection, PrivacySection, ProblemSection, SafetySection } from "@/components/landing/sections";
import { Cursor } from "@/components/motion/cursor";
import { NoiseOverlay } from "@/components/motion/noise-overlay";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { getTranslations } from "next-intl/server";

export default async function LandingPage() {
  const t = await getTranslations("common.a11y");
  return (
    <SmoothScroll>
      <a
        href="#main"
        className="sr-only z-[300] rounded-pill bg-ink px-5 py-3 text-ink-inverse focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t("skip")}
      </a>
      <LandingNav />
      <main id="main" className="overflow-x-clip">
        <Hero />
        <ProblemSection />
        <BetweenSection />
        <PrivacySection />
        <SafetySection />
        <ClinicSection />
        <AshaSection />
        <CtaSection />
      </main>
      <LandingFooter />
      <NoiseOverlay />
      <LandingMotion />
      <Cursor />
    </SmoothScroll>
  );
}
