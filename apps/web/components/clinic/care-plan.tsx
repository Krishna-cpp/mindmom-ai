"use client";
/** Clinician care plan for one mother: assign an ASHA follow-up, schedule an appointment, see status. REAL APIs. */
import * as React from "react";
import {
  assignFollowUp,
  listAppointments,
  listFollowUps,
  scheduleAppointment,
  updateAppointment,
  type AppointmentItem,
  type FollowUpItem,
} from "@/lib/services/support";
import { ServiceError } from "@/lib/services/http";
import { CButton } from "./primitives";

const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const inputCls = "min-h-9 w-full rounded-md border border-border bg-surface-sunken px-2.5 text-[13px] text-ink";

export function CarePlan({ motherId, alertId, canAct }: { motherId: string; alertId?: string; canAct: boolean }) {
  const [tasks, setTasks] = React.useState<FollowUpItem[]>([]);
  const [appts, setAppts] = React.useState<AppointmentItem[]>([]);
  const [note, setNote] = React.useState("");
  const [when, setWhen] = React.useState("");
  const [kind, setKind] = React.useState<"visit" | "call">("call");
  const [busy, setBusy] = React.useState<"" | "task" | "appt">("");
  const [msg, setMsg] = React.useState("");

  const load = React.useCallback(async () => {
    const [t, a] = await Promise.all([listFollowUps(motherId).catch(() => []), listAppointments(motherId).catch(() => [])]);
    setTasks(t);
    setAppts(a);
  }, [motherId]);
  React.useEffect(() => void load(), [load]);

  async function assign(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy("task");
    try {
      await assignFollowUp({ motherId, note, alertId });
      setNote("");
      setMsg("Follow-up sent to her ASHA worker.");
      await load();
    } catch (err) {
      setMsg(err instanceof ServiceError && err.message === "no_asha_assigned" ? "No ASHA worker is assigned to her yet." : "Couldn't assign. Try again.");
    } finally {
      setBusy("");
    }
  }
  async function schedule(e: React.FormEvent) {
    e.preventDefault();
    if (!when) return;
    setBusy("appt");
    try {
      await scheduleAppointment({ motherId, at: new Date(when).toISOString(), kind });
      setWhen("");
      setMsg("Appointment scheduled. She sees it in her app.");
      await load();
    } catch {
      setMsg("Couldn't schedule. Try again.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="flex flex-col gap-5" data-testid="care-plan">
      <div>
        <h3 className="text-[12px] text-ink-subtle">ASHA follow-ups</h3>
        {tasks.length === 0 ? (
          <p className="mt-1 text-[13px] text-ink-muted">None yet.</p>
        ) : (
          <ul className="mt-1 divide-y divide-border">
            {tasks.map((t) => (
              <li key={t.id} className="py-2 text-[13px]" data-testid="followup-row">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink">{t.note}</span>
                  <span className={t.status === "done" ? "shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent-soft-ink" : "shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] text-ink-muted"} data-testid="followup-status">
                    {t.status === "done" ? "Completed" : "Open"}
                  </span>
                </div>
                <p className="text-[12px] text-ink-subtle">
                  {t.assignedTo} · assigned {fmt(t.createdAt)}
                  {t.completedAt && ` · done ${fmt(t.completedAt)}`}
                </p>
                {t.completionNote && <p className="mt-1 text-[12px] text-ink-muted">“{t.completionNote}”</p>}
              </li>
            ))}
          </ul>
        )}
        {canAct && (
          <form onSubmit={assign} className="mt-2 flex gap-2">
            <label className="sr-only" htmlFor={`fu-${motherId}`}>Follow-up note for ASHA</label>
            <input id={`fu-${motherId}`} className={inputCls} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Home visit this week" />
            <CButton type="submit" variant="primary" loading={busy === "task"} disabled={!note.trim()} data-testid="assign-followup">Assign ASHA</CButton>
          </form>
        )}
      </div>

      <div>
        <h3 className="text-[12px] text-ink-subtle">Appointments</h3>
        {appts.filter((a) => a.status === "scheduled").length === 0 ? (
          <p className="mt-1 text-[13px] text-ink-muted">None scheduled.</p>
        ) : (
          <ul className="mt-1 divide-y divide-border">
            {appts.filter((a) => a.status === "scheduled").map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 py-2 text-[13px]">
                <span className="text-ink">{fmt(a.at)} · {a.kind === "call" ? "Call" : "Visit"}</span>
                {canAct && <CButton size="xs" variant="ghost" onClick={() => updateAppointment(a.id, { status: "cancelled" }).then(load)}>Cancel</CButton>}
              </li>
            ))}
          </ul>
        )}
        {canAct && (
          <form onSubmit={schedule} className="mt-2 flex flex-wrap gap-2">
            <label className="sr-only" htmlFor={`ap-${motherId}`}>Appointment time</label>
            <input id={`ap-${motherId}`} type="datetime-local" className={`${inputCls} w-auto flex-1`} value={when} onChange={(e) => setWhen(e.target.value)} />
            <label className="sr-only" htmlFor={`apk-${motherId}`}>Appointment type</label>
            <select id={`apk-${motherId}`} className={`${inputCls} w-auto`} value={kind} onChange={(e) => setKind(e.target.value as "visit" | "call")}>
              <option value="call">Call</option>
              <option value="visit">Visit</option>
            </select>
            <CButton type="submit" loading={busy === "appt"} disabled={!when}>Schedule</CButton>
          </form>
        )}
      </div>
      {msg && <p role="status" className="text-[12px] text-ink-muted">{msg}</p>}
    </div>
  );
}
