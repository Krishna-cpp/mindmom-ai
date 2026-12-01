"use client";

import { HeartHandshake, Phone, Siren } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import helplines from "../../../../config/helplines.json";
import { Sheet } from "../ios/sheet";
import { Button, type ButtonProps } from "../ui/button";
import { cn } from "../ui/cn";

const teleManas = helplines.helplines.find((h) => h.id === "tele-manas")!;
const erss = helplines.helplines.find((h) => h.id === "erss-112")!;

/** Helpline numbers (source of truth: /config/helplines.json). */
export const HELPLINES = {
  teleManas: { tel: teleManas.numbers[0].tel, display: teleManas.numbers[0].display },
  /** toll-free long form, DGHS grouping (docs/SOURCES.md) */
  teleManasTollFree: {
    tel: teleManas.numbers[1]?.tel ?? teleManas.numbers[0].tel,
    // DGHS grouping of the same 11 digits (docs/SOURCES.md): 18008914416 -> 1800-89-14416
    display: (teleManas.numbers[1]?.tel ?? "").replace(/^(\d{4})(\d{2})(\d{5})$/, "$1-$2-$3"),
  },
  emergency: { tel: erss.numbers[0].tel, display: erss.numbers[0].display },
} as const;

/**
 * CrisisSheet — the one-tap support sheet. Calm, never alarming: plum + terracotta, no red.
 * Big tel: links for Tele-MANAS (14416) and 112, plus an optional "ask my care team to call me".
 * Not dismissible by drag (explicit close only) so it can't vanish by accident.
 *
 * <CrisisSheet open={open} onOpenChange={setOpen} onRequestCareTeam={async () => api.requestCallback()} />
 */
export function CrisisSheet({
  open,
  onOpenChange,
  onRequestCareTeam,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestCareTeam?: () => void | Promise<void>;
}) {
  const t = useTranslations("crisis");
  const [state, setState] = React.useState<"idle" | "sending" | "sent">("idle");
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t("title")} description={t("body")} dismissible>
      <div className="flex flex-col gap-3">
        <HelplineCard
          href={`tel:${HELPLINES.teleManas.tel}`}
          icon={<Phone />}
          name={t("teleManas.name")}
          desc={t("teleManas.desc")}
          cta={t("teleManas.call")}
          primary
        />
        <HelplineCard
          href={`tel:${HELPLINES.emergency.tel}`}
          icon={<Siren />}
          name={t("emergency.name")}
          desc={t("emergency.desc")}
          cta={t("emergency.call")}
        />
        {onRequestCareTeam && (
          <div className="mt-2 rounded-lg bg-lilac-soft p-4 text-lilac-ink">
            <p className="text-subhead">{state === "sent" ? t("careTeamSent") : t("careTeamDesc")}</p>
            <Button
              variant="inverse"
              size="lg"
              block
              className="mt-3"
              leadingIcon={<HeartHandshake />}
              loading={state === "sending"}
              disabled={state === "sent"}
              onClick={async () => {
                setState("sending");
                try {
                  await onRequestCareTeam();
                  setState("sent");
                } catch {
                  setState("idle");
                }
              }}
            >
              {t("careTeam")}
            </Button>
          </div>
        )}
      </div>
    </Sheet>
  );
}

function HelplineCard({
  href,
  icon,
  name,
  desc,
  cta,
  primary,
}: {
  href: string;
  icon: React.ReactNode;
  name: string;
  desc: string;
  cta: string;
  primary?: boolean;
}) {
  return (
    <a
      href={href}
      className={cn(
        "group flex items-center gap-4 rounded-lg p-4 transition-transform duration-200 ease-spring active:scale-[0.98] motion-reduce:active:scale-100",
        primary ? "bg-accent text-accent-ink" : "bg-surface-sunken text-ink",
      )}
    >
      <span
        className={cn(
          "grid size-12 shrink-0 place-items-center rounded-pill [&_svg]:size-5",
          primary ? "bg-white/15" : "bg-surface-raised text-accent",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-headline font-semibold">{name}</span>
        <span className={cn("block text-footnote", primary ? "text-accent-ink/85" : "text-ink-muted")}>{desc}</span>
      </span>
      <span className="shrink-0 rounded-pill bg-white/90 px-3.5 py-2 text-subhead font-semibold text-[#2a1b2e] tabular">
        {cta}
      </span>
    </a>
  );
}

/**
 * CrisisButton — always-visible "Get support now" trigger that opens <CrisisSheet>.
 * Put it in every mother/ASHA screen header (variant="soft", size="sm") or as a floating pill.
 */
export function CrisisButton({
  onRequestCareTeam,
  label,
  ...buttonProps
}: Omit<ButtonProps, "onClick"> & { onRequestCareTeam?: () => void | Promise<void>; label?: string }) {
  const t = useTranslations("crisis");
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="soft" size="sm" leadingIcon={<HeartHandshake />} onClick={() => setOpen(true)} {...buttonProps}>
        {label ?? t("button")}
      </Button>
      <CrisisSheet open={open} onOpenChange={setOpen} onRequestCareTeam={onRequestCareTeam} />
    </>
  );
}
