"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { GlassCard } from "@/components/team/primitives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { sendSupportRequest } from "@/lib/services/support";
import { ServiceError } from "@/lib/services/http";
import { assessTextSync } from "@/lib/safety";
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

/** Non-urgent request (REAL: /api/support). Urgent help never goes through here. */
export function SupportRequest({ kind }: { kind: "family" | "callback" | "asha" }) {
  const t = useTranslations("mom.support");
  const { motherId } = useMom();
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"ready" | "sending" | "sent" | "error">("ready");
  const [error, setError] = useState("");
  const crisisHref = `/crisis?from=button${motherId ? `&m=${encodeURIComponent(motherId)}` : ""}`;

  async function submit() {
    if (status === "sending") return;
    setStatus("sending");
    // Safety first, on device. The server screens the text again and raises the alert.
    const local = message.trim() ? assessTextSync(message).crisis : false;
    try {
      const r = await sendSupportRequest(kind, message);
      if (local || r.crisis) return void (window.location.href = crisisHref);
      setMessage("");
      setStatus("sent");
    } catch (e) {
      if (local) return void (window.location.href = crisisHref);
      const code = e instanceof ServiceError ? e.message : "";
      setError(code === "no_family_link" ? t("noFamily") : code === "no_asha_assigned" ? t("noAsha") : t("failed"));
      setStatus("error");
    }
  }

  return (
    <GlassCard as="section" className="!p-4 sm:!p-6">
      <details>
        <summary className="min-h-11 cursor-pointer rounded-md py-2 font-display text-xl">{t(`requests.${kind}`)}</summary>
        <form className="mt-3 space-y-2" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <label className="block text-sm">
            {t("message")}
            <Textarea rows={2} className="mt-1" maxLength={1000} value={message} readOnly={status === "sending"}
              onChange={(event) => { setMessage(event.target.value); setStatus("ready"); }} />
          </label>
          <Button variant="outline" type="submit" loading={status === "sending"} data-testid={`support-send-${kind}`}>{t("send")}</Button>
          {status === "sent" && <p role="status" className="font-medium text-ink">{t(`sent.${kind}`)}</p>}
          {status === "error" && <p role="alert" className="text-sm text-ink">{error}</p>}
        </form>
      </details>
    </GlassCard>
  );
}
