"use client";
/** ASHA: follow-ups assigned by the care team + messages from her mothers. REAL: /api/followups, /api/support. */
import * as React from "react";
import { Check, MessageCircle } from "lucide-react";
import { acknowledgeSupport, completeFollowUp, listFollowUps, listSupportRequests, type FollowUpItem, type SupportItem } from "@/lib/services/support";
import { Button } from "../ui/button";

export function AshaTasks({ online }: { online: boolean }) {
  const [tasks, setTasks] = React.useState<FollowUpItem[]>([]);
  const [msgs, setMsgs] = React.useState<SupportItem[]>([]);
  const [open, setOpen] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!online) return;
    const [t, m] = await Promise.all([listFollowUps().catch(() => []), listSupportRequests().catch(() => [])]);
    setTasks(t);
    setMsgs(m);
  }, [online]);
  React.useEffect(() => void load(), [load]);

  const pending = tasks.filter((t) => t.status === "open");
  const done = tasks.filter((t) => t.status === "done").slice(0, 3);
  const unread = msgs.filter((m) => m.status === "open");
  if (!pending.length && !done.length && !unread.length) return null;

  async function complete(id: string) {
    setBusy(true);
    try {
      await completeFollowUp(id, note);
      setOpen(null);
      setNote("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="asha-tasks" className="mt-6" data-testid="asha-tasks">
      <h2 id="asha-tasks" className="font-display text-[28px] leading-tight text-ink">Tasks</h2>
      {!online && <p className="text-footnote text-ink-muted">Connect to the internet to update tasks.</p>}
      <ul className="mt-3 flex flex-col gap-3">
        {pending.map((t) => (
          <li key={t.id} className="rounded-xl bg-surface-raised p-4 ring-1 ring-border" data-testid="asha-task">
            <p className="text-headline text-ink">{t.firstName || "Mother"}: {t.note}</p>
            <p className="text-caption text-ink-subtle">From the care team · {new Date(t.createdAt).toLocaleDateString()}</p>
            {open === t.id ? (
              <div className="mt-3 flex flex-col gap-2">
                <label className="text-footnote text-ink-muted">
                  What happened? (optional)
                  <textarea className="mt-1 w-full rounded-lg border border-border bg-surface p-2 text-body text-ink" rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
                </label>
                <div className="flex gap-2">
                  <Button size="sm" loading={busy} disabled={!online} onClick={() => complete(t.id)} data-testid="asha-task-done">Mark done</Button>
                  <Button size="sm" variant="outline" onClick={() => setOpen(null)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <Button size="sm" variant="outline" className="mt-3" leadingIcon={<Check />} disabled={!online} onClick={() => (setOpen(t.id), setNote(""))} data-testid="asha-task-complete">
                Complete visit
              </Button>
            )}
          </li>
        ))}
        {done.map((t) => (
          <li key={t.id} className="rounded-xl p-4 ring-1 ring-border">
            <p className="text-subhead text-ink-muted">{t.firstName || "Mother"}: {t.note}</p>
            <p className="text-caption text-ink-subtle">Done {t.completedAt ? new Date(t.completedAt).toLocaleDateString() : ""}</p>
          </li>
        ))}
        {unread.map((m) => (
          <li key={m.id} className="rounded-xl bg-surface-raised p-4 ring-1 ring-border">
            <p className="flex items-center gap-2 text-headline text-ink"><MessageCircle className="size-4" aria-hidden /> {m.mother.firstName || "A mother"} asked you to get in touch</p>
            {m.message && <p className="mt-1 text-body text-ink">“{m.message}”</p>}
            <Button size="sm" variant="outline" className="mt-3" disabled={!online} onClick={() => acknowledgeSupport(m.id).then(load)}>I&apos;ll contact her</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
