"use client";
/** Clinician appointments: week calendar + list. REAL: /api/appointments. */
import Link from "next/link";
import * as React from "react";
import { listAppointments, updateAppointment, type AppointmentItem } from "@/lib/services/support";
import { CButton, Panel } from "./primitives";
import { cn } from "../ui/cn";

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

export function AppointmentsView() {
  const [items, setItems] = React.useState<AppointmentItem[] | null>(null);
  const [view, setView] = React.useState<"calendar" | "list">("calendar");
  const [offset, setOffset] = React.useState(0);
  const load = React.useCallback(() => listAppointments().then(setItems).catch(() => setItems([])), []);
  React.useEffect(() => void load(), [load]);

  const scheduled = (items ?? []).filter((a) => a.status === "scheduled");
  const start = day(new Date());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + offset * 7); // Monday
  const days = Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const todayKey = day(new Date()).getTime();

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[20px] font-semibold text-ink">Appointments</h1>
        <div role="tablist" aria-label="View" className="flex rounded-md border border-border p-0.5">
          {(["calendar", "list"] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cn("min-h-8 rounded px-3 text-[13px] capitalize", view === v ? "bg-surface-raised text-ink" : "text-ink-muted")}>
              {v}
            </button>
          ))}
        </div>
      </header>

      {items === null ? (
        <p className="text-[13px] text-ink-muted">Loading…</p>
      ) : view === "calendar" ? (
        <Panel
          title={`${days[0]!.toLocaleDateString(undefined, { day: "numeric", month: "short" })} – ${days[6]!.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}
          actions={
            <>
              <CButton size="xs" onClick={() => setOffset((o) => o - 1)} aria-label="Previous week">‹</CButton>
              <CButton size="xs" onClick={() => setOffset(0)}>This week</CButton>
              <CButton size="xs" onClick={() => setOffset((o) => o + 1)} aria-label="Next week">›</CButton>
            </>
          }
        >
          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-7">
            {days.map((d) => {
              const list = scheduled.filter((a) => day(new Date(a.at)).getTime() === d.getTime()).sort((a, b) => a.at.localeCompare(b.at));
              return (
                <li key={d.toISOString()} className={cn("min-h-28 rounded-lg border border-border p-2", d.getTime() === todayKey && "border-accent")}>
                  <p className="text-[12px] text-ink-subtle">{d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}</p>
                  <ul className="mt-1 flex flex-col gap-1">
                    {list.map((a) => (
                      <li key={a.id}>
                        <Link href={`/clinic/m/${a.motherId}`} className="block rounded bg-accent-soft px-1.5 py-1 text-[12px] text-accent-soft-ink hover:underline">
                          {time(a.at)} {a.firstName || "Mother"} · {a.kind === "call" ? "Call" : "Visit"}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
        </Panel>
      ) : (
        <Panel title="Upcoming">
          {scheduled.length === 0 ? (
            <p className="text-[13px] text-ink-muted">Nothing scheduled. Schedule from a mother&apos;s page.</p>
          ) : (
            <ul className="divide-y divide-border">
              {scheduled.sort((a, b) => a.at.localeCompare(b.at)).map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]">
                  <Link href={`/clinic/m/${a.motherId}`} className="text-ink hover:underline">
                    {new Date(a.at).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {a.firstName || "Mother"} · {a.kind === "call" ? "Call" : "Visit"}
                  </Link>
                  <CButton size="xs" variant="ghost" onClick={() => updateAppointment(a.id, { status: "cancelled" }).then(load)}>Cancel</CButton>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
      <p className="text-[12px] text-ink-subtle">Schedule and reschedule from a mother&apos;s page (Care plan). She sees upcoming times in her app, without your notes.</p>
    </div>
  );
}
