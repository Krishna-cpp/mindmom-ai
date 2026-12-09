import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  const tc = await getTranslations("common");
  return (
    <main className="flex min-h-dvh flex-col px-6 py-6">
      <Link href="/" className="w-fit rounded-pill" aria-label="MindMom home">
        <Logo className="text-[1.4rem]" />
      </Link>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-16">
        <p className="text-callout text-ink-muted tabular">404</p>
        <h1 className="mt-2 font-display text-title-1 text-ink">{t("title")}</h1>
        <p className="mt-3 text-callout text-ink-muted">{t("body")}</p>
        <Button asChild size="lg" className="mt-8 w-fit">
          <Link href="/">
            <ArrowLeft aria-hidden />
            {t("home")}
          </Link>
        </Button>
      </div>
      <p className="mx-auto max-w-2xl text-caption text-ink-muted">{tc("disclaimer")}</p>
    </main>
  );
}
