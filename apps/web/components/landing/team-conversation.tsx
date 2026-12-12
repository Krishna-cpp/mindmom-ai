"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

export function LandingConversation() {
  const t = useTranslations("teamConversation");
  const [showReply, setShowReply] = useState(false);

  return (
      <div className="team-conversation-copy">
      <h2>{t("title")}</h2>
      <div className="team-conversation-card">
        <p className="pop-kicker">{t("simulated")}</p>
        <div aria-live="polite" className="team-conversation-log">
          <p>{t("example")}</p>
          {showReply && <p>{t("reply")}</p>}
        </div>
        <button type="button" className="pop-pill" onClick={() => setShowReply((current) => !current)}>
          {t(showReply ? "reset" : "showReply")}
        </button>
      </div>
    </div>
  );
}
