"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { GlassCard } from "@/components/cinematic/glass";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { simulateSupportRequest } from "@/lib/services/support";
import { useMom } from "./mom-context";

export function UrgentHelpLink({ sessionMotherId }: { sessionMotherId?: string }) {
  const { motherId } = useMom();
  const id = motherId ?? sessionMotherId;
  const t = useTranslations("mom.support");
  return (
    <Button asChild block className="mt-3">
      <a href={`/crisis?from=button${id ? `&m=${encodeURIComponent(id)}` : ""}`}>{t("urgentAction")}</a>
    </Button>
  );
}

export function SupportRequest({ kind }: { kind: "family" | "callback" | "asha" }) {
  const t = useTranslations("mom.support");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"ready" | "sending" | "sent">("ready");

  async function submit() {
    if (status === "sending") return;
    setStatus("sending");
    await simulateSupportRequest();
    setMessage("");
    setStatus("sent");
  }

  return (
    <GlassCard as="section" className="!p-4 sm:!p-6">
      <details>
        <summary className="min-h-11 cursor-pointer rounded-md py-2 font-display text-xl">
          {t(`requests.${kind}`)}
          <span className="ml-2 font-mono text-[11px] uppercase text-ink-muted">{t("demoLabel")}</span>
        </summary>
        <form className="mt-3 space-y-2" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <label className="block text-sm">
            {t("message")}
            <Textarea rows={2} className="mt-1" maxLength={1000} value={message} readOnly={status === "sending"}
              onChange={(event) => { setMessage(event.target.value); setStatus("ready"); }} />
          </label>
          <Button variant="outline" type="submit" loading={status === "sending"}>{t("send")}</Button>
          {status === "sent" && <p role="status" className="font-medium text-ink">{t("demo")}</p>}
        </form>
      </details>
    </GlassCard>
  );
}
