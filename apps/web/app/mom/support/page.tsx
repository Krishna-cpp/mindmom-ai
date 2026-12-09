import { getTranslations } from "next-intl/server";
import { DisplayTitle, GlassCard, GlassPanel, MonoLabel } from "@/components/cinematic/glass";
import { HELPLINES } from "@/components/crisis/helplines";
import { DawnBackdrop } from "@/components/mom/dawn-backdrop";
import { SupportRequest, UrgentHelpLink } from "@/components/mom/support-request";
import { getSession } from "@/lib/http";

export default async function SupportPage() {
  const [t, session] = await Promise.all([getTranslations("mom.support"), getSession()]);
  const tel = "flex min-h-11 items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm font-medium underline decoration-border-strong underline-offset-4";
  return (
    <main className="relative px-4 py-5 sm:px-0">
      <DawnBackdrop />
      <div className="relative space-y-3">
        <GlassPanel className="!p-4 sm:!p-6">
          <DisplayTitle size="lg" lead={t("title")} />
          <section className="mt-4 rounded-2xl bg-accent-soft p-3" aria-labelledby="urgent-heading">
            <MonoLabel as="h2" id="urgent-heading">{t("urgent")}</MonoLabel>
            <a className={tel} href={`tel:${HELPLINES.emergency.tel}`}>{t("emergency")} <span>{HELPLINES.emergency.display}</span></a>
            <a className={tel} href={`tel:${HELPLINES.teleManas.tel}`}>Tele-MANAS <span>{HELPLINES.teleManas.display}</span></a>
            <a className={tel} href={`tel:${HELPLINES.teleManasTollFree.tel}`}>{t("tollFree")} <span>{HELPLINES.teleManasTollFree.display}</span></a>
            <UrgentHelpLink sessionMotherId={session?.role === "mother" ? session.motherId : undefined} />
          </section>
        </GlassPanel>
        <SupportRequest kind="family" />
        <SupportRequest kind="callback" />
        <SupportRequest kind="asha" />
        <GlassCard as="section" className="!p-4 sm:!p-6">
          <MonoLabel as="h2">{t("professional")}</MonoLabel>
          <p className="mt-2 text-sm text-ink-muted">{t("professionalBody")}</p>
          <a className={tel} href={`tel:${HELPLINES.teleManas.tel}`}>Tele-MANAS <span>{HELPLINES.teleManas.display}</span></a>
        </GlassCard>
      </div>
    </main>
  );
}
