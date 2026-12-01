"use client";

import type { ActionType } from "@mindmom/shared";
import { CalendarClock, Check, CheckCheck, ChevronsUp, HeartHandshake, NotebookPen, Phone, Siren } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { HELPLINES } from "../crisis/crisis-support";
import { cn } from "../ui/cn";
import { Dialog } from "../ui/dialog";
import { toast } from "../ui/toaster";
import { postAction, type MotherAlert } from "./api";
import { ago, isActive, triggerSummary, type T } from "./format";
import { CButton, KindGlyph } from "./primitives";

const KIND_RANK = { hard_crisis: 4, elevated: 3, drift: 2, watch: 1 } as const;

/**
 * Action bar for one mother. Acts on one of her active flags (default: the most
 * severe, or the one selected in the queue). Every action is POSTed to
 * /api/alerts/:id/actions, which writes the hash-chained audit log server-side.
 */
export function ActionBar({
  alerts,
  focusAlertId,
  canAct,
  onDone,
  compact,
}: {
  alerts: MotherAlert[];
  focusAlertId?: string;
  canAct: boolean;
  onDone: () => void;
  compact?: boolean;
}) {
  const tr = useTranslations("clinic");
  const t = tr as unknown as T;
  const active = React.useMemo(
    () => alerts.filter((a) => isActive(a.status)).sort((a, b) => KIND_RANK[b.kind] - KIND_RANK[a.kind] || +new Date(b.createdAt) - +new Date(a.createdAt)),
    [alerts],
  );
  const [target, setTarget] = React.useState<string | undefined>(focusAlertId);
  React.useEffect(() => {
    if (focusAlertId && active.some((a) => a.id === focusAlertId)) setTarget(focusAlertId);
  }, [focusAlertId, active]);
  const current = active.find((a) => a.id === target) ?? active[0] ?? null;

  const [busy, setBusy] = React.useState<ActionType | null>(null);
  const [noteOpen, setNoteOpen] = React.useState(false);
  const [visitOpen, setVisitOpen] = React.useState(false);
  const [note, setNote] = React.useState("");
  const [when, setWhen] = React.useState(() => defaultVisit());

  const run = async (type: ActionType, extra: { note?: string; scheduledFor?: string } = {}) => {
    if (!current) return;
    setBusy(type);
    try {
      await postAction(current.id, type, extra);
      toast.success(tr(`actionsPast.${type}`), { description: tr("actionBar.audited") });
      onDone();
      return true;
    } catch (e) {
      toast.error(tr("states.actionFailed"), { description: (e as Error).message });
      return false;
    } finally {
      setBusy(null);
    }
  };

  if (!canAct) {
    return <p className="text-[12px] text-ink-subtle">{tr("actionBar.readOnly")}</p>;
  }

  const disabled = !current;
  const tm = HELPLINES.teleManas.display;
  return (
    <div className="flex flex-col gap-2" data-testid="action-bar">
      <div className="flex flex-wrap items-center gap-1.5">
        {active.length > 1 ? (
          <div className="mr-1 flex items-center gap-1" role="radiogroup" aria-label={tr("actionBar.actingOn")}>
            <span className="mr-0.5 text-[11.5px] text-ink-subtle">{tr("actionBar.actingOn")}</span>
            {active.map((a) => (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={a.id === current?.id}
                onClick={() => setTarget(a.id)}
                title={triggerSummary(a, t)}
                className={cn(
                  "inline-flex h-6 items-center gap-1.5 rounded-[6px] px-1.5 text-[11.5px] ring-1 ring-inset transition-colors",
                  a.id === current?.id ? "bg-ink/[0.08] text-ink ring-border-strong/60" : "text-ink-muted ring-border hover:text-ink",
                )}
              >
                <KindGlyph kind={a.kind} size={9} />
                {tr(`kindsShort.${a.kind}`)} · {ago(a.createdAt)}
              </button>
            ))}
          </div>
        ) : current ? (
          <span className="mr-1 inline-flex items-center gap-1.5 text-[11.5px] text-ink-subtle">
            <KindGlyph kind={current.kind} size={9} />
            {tr("actionBar.actingOnOne", { what: triggerSummary(current, t) })}
          </span>
        ) : (
          <span className="mr-1 text-[11.5px] text-ink-subtle">{tr("actionBar.noActive")}</span>
        )}
      </div>
      <div className={cn("flex flex-wrap items-center gap-1.5", compact && "gap-1")}>
        {current?.status === "open" && (
          <CButton size="md" icon={<Check />} kbd="A" loading={busy === "acknowledge"} disabled={disabled} onClick={() => run("acknowledge")}>
            {tr("actions.acknowledge")}
          </CButton>
        )}
        <CButton size="md" icon={<Phone />} loading={busy === "call"} disabled={disabled} onClick={() => run("call")}>
          {tr("actions.call")}
        </CButton>
        <CButton size="md" icon={<HeartHandshake />} loading={busy === "refer_counselor"} disabled={disabled} onClick={() => run("refer_counselor")}>
          {tr("actions.refer_counselor")}
        </CButton>
        <CButton
          size="md"
          icon={<Siren />}
          loading={busy === "refer_telemanas"}
          disabled={disabled}
          onClick={() => run("refer_telemanas")}
          variant={current?.kind === "hard_crisis" ? "danger" : "secondary"}
        >
          {tr("actions.refer_telemanas", { number: tm })}
        </CButton>
        <CButton size="md" icon={<CalendarClock />} disabled={disabled} onClick={() => setVisitOpen(true)}>
          {tr("actions.schedule_visit")}
        </CButton>
        <CButton size="md" icon={<NotebookPen />} disabled={disabled} onClick={() => setNoteOpen(true)}>
          {tr("actions.note")}
        </CButton>
        {current && current.status !== "escalated" && (
          <CButton size="md" variant="ghost" icon={<ChevronsUp />} kbd="E" loading={busy === "escalate"} onClick={() => run("escalate")}>
            {tr("actions.escalate")}
          </CButton>
        )}
        <span className="flex-1" />
        <CButton
          size="md"
          variant="primary"
          icon={<CheckCheck />}
          kbd="R"
          loading={busy === "mark_reviewed"}
          disabled={disabled}
          onClick={() => run("mark_reviewed")}
          data-testid="mark-reviewed"
        >
          {tr("actions.mark_reviewed")}
        </CButton>
      </div>

      <Dialog
        open={noteOpen}
        onOpenChange={setNoteOpen}
        title={tr("actionBar.noteTitle")}
        description={tr("actionBar.noteBody")}
        size="sm"
        className="!p-5 [&_h2]:!font-sans [&_h2]:!text-[15px] [&_h2]:!font-semibold"
        footer={
          <>
            <CButton size="md" variant="ghost" onClick={() => setNoteOpen(false)}>
              {tr("actionBar.cancel")}
            </CButton>
            <CButton
              size="md"
              variant="primary"
              disabled={!note.trim()}
              loading={busy === "note"}
              onClick={async () => {
                if (await run("note", { note: note.trim() })) {
                  setNote("");
                  setNoteOpen(false);
                }
              }}
            >
              {tr("actionBar.saveNote")}
            </CButton>
          </>
        }
      >
        <textarea
          autoFocus
          value={note}
          maxLength={2000}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={async (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && note.trim()) {
              if (await run("note", { note: note.trim() })) {
                setNote("");
                setNoteOpen(false);
              }
            }
          }}
          rows={5}
          placeholder={tr("actionBar.notePlaceholder")}
          className="w-full resize-y rounded-[8px] bg-surface-sunken p-3 text-[13px] text-ink ring-1 ring-inset ring-border placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-focus"
        />
        <p className="mt-1.5 text-[11px] text-ink-subtle">{tr("actionBar.noteHint")}</p>
      </Dialog>

      <Dialog
        open={visitOpen}
        onOpenChange={setVisitOpen}
        title={tr("actionBar.visitTitle")}
        description={tr("actionBar.visitBody")}
        size="sm"
        className="!p-5 [&_h2]:!font-sans [&_h2]:!text-[15px] [&_h2]:!font-semibold"
        footer={
          <>
            <CButton size="md" variant="ghost" onClick={() => setVisitOpen(false)}>
              {tr("actionBar.cancel")}
            </CButton>
            <CButton
              size="md"
              variant="primary"
              loading={busy === "schedule_visit"}
              disabled={!when}
              onClick={async () => {
                const iso = new Date(when).toISOString();
                if (await run("schedule_visit", { scheduledFor: iso, note: note.trim() || undefined })) setVisitOpen(false);
              }}
            >
              {tr("actionBar.schedule")}
            </CButton>
          </>
        }
      >
        <label className="flex flex-col gap-1.5 text-[12px] text-ink-muted">
          {tr("actionBar.visitWhen")}
          <input
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
            className="h-9 rounded-[8px] bg-surface-sunken px-3 font-mono text-[13px] text-ink ring-1 ring-inset ring-border [color-scheme:dark] focus-visible:outline-none focus-visible:ring-focus"
          />
        </label>
      </Dialog>
    </div>
  );
}

function defaultVisit() {
  const d = new Date(Date.now() + 86_400_000);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
