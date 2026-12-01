"use client";
/**
 * Client-side crisis actions. If the screen was opened from the "talk to someone now"
 * button (?from=button) we raise the hard alert here; other entry points (EPDS item 10,
 * crisis language) have already escalated server-side before navigating here.
 */
import { useEffect, useState } from "react";
import Link from "next/link";

export function CrisisActions({ sent }: { sent?: string }) {
  const [notified, setNotified] = useState<"idle" | "sent" | "queued">("idle");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const motherId = params.get("m") ?? window.localStorage.getItem("mm_mother_id");
    if (params.get("from") !== "button" || !motherId) return;
    const body = JSON.stringify({ motherId });
    fetch("/api/help-now", { method: "POST", headers: { "content-type": "application/json" }, body })
      .then((r) => setNotified(r.ok ? "sent" : "queued"))
      .catch(() => {
        // Offline: queue for background sync; the tel: links above still work.
        try {
          const q = JSON.parse(window.localStorage.getItem("mm_help_queue") ?? "[]");
          q.push({ motherId, at: new Date().toISOString() });
          window.localStorage.setItem("mm_help_queue", JSON.stringify(q));
        } catch {
          /* ignore */
        }
        setNotified("queued");
      });
  }, []);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {notified === "sent" && <p role="status" className="text-sm">{sent ?? "Your care team has been asked to contact you."}</p>}
      {notified === "queued" && <p role="status" className="text-sm">You seem to be offline. We&rsquo;ll let your care team know as soon as you reconnect. Calling still works.</p>}
      <Link href="/mom" className="min-h-11 px-4 py-3 text-base underline underline-offset-4 opacity-80">
        I&rsquo;m safe for now — go back
      </Link>
    </div>
  );
}
