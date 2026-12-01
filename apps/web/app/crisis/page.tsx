/**
 * Crisis screen — deliberately simple and dependency-light so it renders even when
 * everything else is broken; the service worker pre-caches it for offline use.
 * Renders in the mother's language (NEXT_LOCALE cookie). Numbers come only from config/helplines.json.
 * Calm language; one-tap calls; no forms; no scores.
 */
import { getTranslations } from "next-intl/server";
import { HelplinesConfig } from "@mindmom/shared";
import raw from "../../../../config/helplines.json";
import { CrisisActions } from "./actions";

export const metadata = { title: "You're not alone · MindMom" };

const helplines = HelplinesConfig.parse(raw);

export default async function CrisisPage() {
  const t = await getTranslations("crisis");
  const crisis = helplines.helplines.find((h) => h.scope === "crisis");
  const emergency = helplines.helplines.find((h) => h.scope === "emergency");
  return (
    <main
      data-theme="mother"
      className="min-h-dvh px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(3rem,env(safe-area-inset-top))]"
      style={{ background: "var(--color-bg, #F6F1EA)", color: "var(--color-ink, #2A1B2E)" }}
    >
      <div className="mx-auto flex max-w-md flex-col gap-8">
        <div aria-hidden className="mx-auto size-28 rounded-full opacity-90 motion-safe:animate-[pulse_6s_ease-in-out_infinite]" style={{ background: "radial-gradient(circle at 35% 30%, #F4C7B0, #C8745A 55%, #8E6C9B)" }} />
        <header className="text-center">
          <h1 className="font-serif text-4xl leading-tight tracking-tight">{t("title")}</h1>
          <p className="mt-3 text-lg opacity-80">{t("body")}</p>
        </header>

        {crisis && (
          <section aria-labelledby="tm" className="rounded-3xl p-5 shadow-sm" style={{ background: "rgba(255,255,255,0.7)" }}>
            <h2 id="tm" className="text-xl font-semibold">{t("teleManas.name")}</h2>
            <p className="mt-1 text-sm opacity-75">{t("teleManas.desc")}</p>
            <div className="mt-4 flex flex-col gap-3">
              {crisis.numbers.map((n) => (
                <a
                  key={n.tel}
                  href={`tel:${n.tel}`}
                  className="flex min-h-14 items-center justify-center rounded-full text-lg font-semibold text-white focus-visible:outline-4 focus-visible:outline-offset-2"
                  style={{ background: "#2A1B2E" }}
                >
                  ☎ {n.display}
                </a>
              ))}
            </div>
          </section>
        )}

        {emergency && (
          <section aria-labelledby="em" className="rounded-3xl p-5" style={{ background: "rgba(255,255,255,0.5)" }}>
            <h2 id="em" className="text-lg font-semibold">{t("emergency.name")}</h2>
            <p className="mt-1 text-sm opacity-75">{t("emergency.desc")}</p>
            <a href={`tel:${emergency.numbers[0]!.tel}`} className="mt-3 flex min-h-14 items-center justify-center rounded-full border-2 text-lg font-semibold" style={{ borderColor: "#2A1B2E" }}>
              ☎ {emergency.numbers[0]!.display}
            </a>
          </section>
        )}

        <CrisisActions sent={t("careTeamSent")} />

        <p className="text-center text-xs opacity-60">Helplines last checked {helplines.lastVerified}.</p>
      </div>
    </main>
  );
}
