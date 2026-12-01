import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { NoiseOverlay } from "@/components/motion/noise-overlay";
import { Orb } from "@/components/orb/orb";
import { Button } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  const tc = await getTranslations("common");
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-16 text-center">
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(50% 40% at 50% 38%, color-mix(in oklab, var(--mm-orb-1) 40%, transparent), transparent 70%)",
        }}
      />
      <Link href="/" className="absolute left-6 top-6 rounded-pill" aria-label="MindMom home">
        <Logo className="text-[1.4rem]" />
      </Link>
      <div className="relative w-[min(70vw,320px)]">
        <Orb mood="calm" />
        <span
          aria-hidden
          className="absolute inset-0 grid place-items-center font-display text-[clamp(4rem,14vw,7rem)] italic text-[#2a1b2e]/80"
        >
          404
        </span>
      </div>
      <h1 className="mt-10 max-w-[16ch] font-display text-display-lg text-ink">{t("title")}</h1>
      <p className="mt-4 max-w-md text-body text-ink-muted">{t("body")}</p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/">
          <ArrowLeft aria-hidden />
          {t("home")}
        </Link>
      </Button>
      <p className="absolute inset-x-6 bottom-6 mx-auto max-w-2xl text-caption text-ink-muted">{tc("disclaimer")}</p>
      <NoiseOverlay />
    </main>
  );
}
