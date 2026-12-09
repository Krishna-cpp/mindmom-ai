"use client";
/** Family view: only what she chose to share (requests addressed to family). Never check-ins, scores or care notes. */
import * as React from "react";
import { Check, Phone } from "lucide-react";
import { acknowledgeSupport, familyOverview, type FamilyRequest } from "@/lib/services/support";
import { DisplayTitle, GlassCard, GlassPanel, MonoLabel } from "../cinematic/glass";
import { HELPLINES } from "../crisis/helplines";

const TIPS = [
  "Offer something specific: “I'll take the baby from 2 to 4 so you can sleep.”",
  "Listen without fixing. “That sounds hard” is often enough.",
  "Take on one task without being asked: a meal, laundry, a night feed.",
  "Sadness, worry or exhaustion that lasts beyond two weeks is worth raising with her care team. It is common and it is treatable.",
];

export function FamilyApp() {
  const [data, setData] = React.useState<{ mothers: Array<{ id: string; firstName: string }>; requests: FamilyRequest[] } | null>(null);
  const [error, setError] = React.useState(false);
  const load = React.useCallback(() => familyOverview().then((d) => (setData(d), setError(false))).catch(() => setError(true)), []);
  React.useEffect(() => {
    void load();
    const id = setInterval(load, 15_000);
    return () => clearInterval(id);
  }, [load]);

  const name = data?.mothers[0]?.firstName;
  const open = data?.requests.filter((r) => r.status === "open") ?? [];
  const past = data?.requests.filter((r) => r.status !== "open").slice(0, 5) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4">
      <GlassPanel className="mm-enter">
        <MonoLabel as="p" className="min-h-[1.5em]">Trusted family{name ? ` · ${name}` : ""}</MonoLabel>
        <DisplayTitle as="h1" size="md" className="mt-2" lead="Supporting her" />
        <p className="mt-3 text-sm text-[var(--mm-ink-muted)]">
          You see only the requests she sends you. Her check-ins, journal and anything she shares with her care team stay private. She can remove your access at any time.
        </p>
        <p className="mt-4 min-h-[1.5em] text-[15px] font-medium" role="status">
          {error ? "Couldn't load. Retrying…" : data && data.mothers.length === 0 ? "You are not connected to anyone right now." : ""}
        </p>
      </GlassPanel>

      <GlassCard as="section" aria-labelledby="fam-req" className="!p-5 sm:!p-6" data-testid="family-requests">
        <MonoLabel as="h2" id="fam-req">Requests</MonoLabel>
        {open.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--mm-ink-muted)]">Nothing new. When she asks for help, it appears here.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {open.map((r) => (
              <li key={r.id} className="rounded-2xl border border-[var(--mm-border)] bg-[var(--mm-surface)] p-4" data-testid="family-request">
                <p className="text-[15px] font-medium">{r.firstName || "She"} asked for your support</p>
                {r.message && <p className="mt-1 text-[15px]">“{r.message}”</p>}
                <p className="mt-1 text-xs text-[var(--mm-ink-subtle)]">{new Date(r.createdAt).toLocaleString()}</p>
                <button type="button" onClick={() => acknowledgeSupport(r.id).then(load)} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--mm-ink)] px-5 text-sm font-medium text-[var(--mm-ink-inverse)]" data-testid="family-ack">
                  <Check className="size-4" aria-hidden /> I&apos;m on it
                </button>
              </li>
            ))}
          </ul>
        )}
        {past.length > 0 && (
          <ul className="mt-4 flex flex-col gap-1 border-t border-[var(--mm-border)] pt-3">
            {past.map((r) => (
              <li key={r.id} className="text-sm text-[var(--mm-ink-muted)]" data-testid="family-acked">
                <Check className="mr-1 inline size-3.5" aria-hidden /> You responded {r.acknowledgedAt ? new Date(r.acknowledgedAt).toLocaleString() : ""}
                {r.message ? ` · “${r.message.slice(0, 60)}${r.message.length > 60 ? "…" : ""}”` : ""}
              </li>
            ))}
          </ul>
        )}
      </GlassCard>

      <GlassCard as="section" className="!p-5 sm:!p-6">
        <MonoLabel as="h2">How to help</MonoLabel>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
          {TIPS.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </GlassCard>

      <GlassCard as="section" className="mm-safety-layer !p-5 sm:!p-6">
        <MonoLabel as="h2">If you are worried about her safety</MonoLabel>
        <ul className="mt-3 flex flex-col gap-2 text-[15px]">
          <li><a className="inline-flex min-h-11 items-center gap-2 underline underline-offset-2" href={`tel:${HELPLINES.emergency.tel}`}><Phone className="size-4" aria-hidden /> Emergency {HELPLINES.emergency.display}</a></li>
          <li><a className="inline-flex min-h-11 items-center gap-2 underline underline-offset-2" href={`tel:${HELPLINES.teleManas.tel}`}><Phone className="size-4" aria-hidden /> Tele-MANAS {HELPLINES.teleManas.display}</a></li>
        </ul>
      </GlassCard>
    </div>
  );
}
