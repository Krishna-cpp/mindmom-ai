import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { prisma } from "@/lib/db";
import { Dock } from "@/components/team/dock";

export const metadata: Metadata = { title: "Admin · MindMom", robots: { index: false } };
export const dynamic = "force-dynamic";

const ROLES = ["mother", "asha", "counselor", "clinician", "family", "admin"] as const;

/** Admin overview. Server-enforced (audit:read). Counts and audit events only: no names, no clinical content. */
export default async function AdminPage() {
  const s = await getSession();
  if (!can(s, "audit:read") || s?.role !== "admin") redirect("/signin#demo");
  const [users, mothers, openAlerts, openFollowUps, links, events] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.mother.count(),
    prisma.alert.count({ where: { status: "open" } }),
    prisma.followUpTask.count({ where: { status: "open" } }),
    prisma.familyLink.count({ where: { revokedAt: null } }),
    prisma.auditLog.findMany({ orderBy: { id: "desc" }, take: 15, select: { id: true, at: true, role: true, action: true, entity: true } }),
  ]);
  const byRole = Object.fromEntries(users.map((u) => [u.role, u._count._all]));
  const stats: Array<[string, number]> = [["Mothers enrolled", mothers], ["Open alerts", openAlerts], ["Open ASHA follow-ups", openFollowUps], ["Active family links", links]];

  return (
    <main data-theme="clinic" className="team-staff min-h-dvh bg-[var(--mm-bg)] px-[var(--mm-gutter)] pb-28 pt-10 text-[var(--mm-ink)]">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-8">
        <header>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--mm-ink-subtle)]">Admin · synthetic demo data</p>
          <h1 className="mt-2 font-display text-4xl">Overview</h1>
        </header>
        <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-[var(--mm-border)] bg-[var(--mm-surface)] p-4">
              <p className="text-[12px] text-[var(--mm-ink-subtle)]">{k}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{v}</p>
            </div>
          ))}
        </section>
        <section aria-labelledby="users">
          <h2 id="users" className="text-[13px] font-semibold">Accounts by role</h2>
          <table className="mt-2 w-full text-[13px]">
            <tbody>
              {ROLES.map((r) => (
                <tr key={r} className="border-b border-[var(--mm-border)]">
                  <th scope="row" className="py-2 text-left font-normal capitalize text-[var(--mm-ink-muted)]">{r}</th>
                  <td className="py-2 text-right tabular-nums">{byRole[r] ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[12px] text-[var(--mm-ink-subtle)]">Demo accounts. In production, roles come from the hospital identity provider and are never self-selected.</p>
        </section>
        <section aria-labelledby="events">
          <div className="flex items-baseline justify-between">
            <h2 id="events" className="text-[13px] font-semibold">Recent audit events</h2>
            <Link href="/clinic/audit" className="text-[13px] text-[var(--mm-accent)] underline underline-offset-2">Full log & chain check</Link>
          </div>
          <ul className="mt-2 divide-y divide-[var(--mm-border)] font-mono text-[12px]">
            {events.map((e) => (
              <li key={String(e.id)} className="flex flex-wrap gap-x-3 py-2">
                <span className="text-[var(--mm-ink-subtle)]">{e.at.toISOString().slice(0, 19).replace("T", " ")}</span>
                <span>{e.role}</span>
                <span className="text-[var(--mm-accent)]">{e.action}</span>
                <span className="text-[var(--mm-ink-subtle)]">{e.entity}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <Dock role="admin" />
    </main>
  );
}
