"use client";

import type { AlertKind } from "@mindmom/shared";
import {
  Activity,
  BarChart3,
  Command as CommandIcon,
  Inbox,
  Keyboard,
  LogOut,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { LogoMark } from "../brand/logo";
import { cn } from "../ui/cn";
import { CommandPalette, type CommandGroup, type CommandItem } from "../ui/command-palette";
import { Dialog } from "../ui/dialog";
import { Kbd } from "../ui/kbd";
import { toast } from "../ui/toaster";
import { api, useApi, type ApiState, type QueueAlert, type RosterMother, type Session, type StaffRole } from "./api";
import { LOCALE_SHORT, isActive } from "./format";
import { LiveProvider, useLive, useLiveEvent, type LiveStatus } from "./live";
import { KindGlyph, isTypingTarget } from "./primitives";

/* ---------------------------------------------------------------------------
   Permissions (client mirror of lib/rbac — UI affordances only; the server
   enforces). Kept tiny on purpose.
   --------------------------------------------------------------------------- */
const PERMS: Record<StaffRole, { queue: boolean; mothers: boolean; act: boolean; fhir: boolean; cohort: boolean; audit: boolean }> = {
  clinician: { queue: true, mothers: true, act: true, fhir: true, cohort: true, audit: true },
  counselor: { queue: true, mothers: true, act: true, fhir: false, cohort: false, audit: true },
  admin: { queue: false, mothers: false, act: false, fhir: true, cohort: true, audit: true },
};
export type Perms = (typeof PERMS)[StaffRole];

interface ConsoleCtx {
  session: Session & { role: StaffRole };
  perms: Perms;
  alerts: ApiState<{ alerts: QueueAlert[] }>;
  roster: ApiState<{ mothers: RosterMother[] }>;
  /** alert ids that just arrived via SSE (attention animation) */
  fresh: Set<string>;
  openPalette: () => void;
  /** pages contribute context commands to ⌘K */
  setPageCommands: (groups: CommandGroup[]) => void;
}
const Ctx = React.createContext<ConsoleCtx | null>(null);
export function useConsole() {
  const c = React.useContext(Ctx);
  if (!c) throw new Error("useConsole outside <ClinicShell>");
  return c;
}

export function ClinicShell({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null | undefined>(undefined);
  React.useEffect(() => {
    api<{ session: Session | null }>("/api/auth/demo")
      .then((r) => setSession(r.session))
      .catch(() => setSession(null));
  }, []);

  const staff = session && (session.role === "clinician" || session.role === "counselor" || session.role === "admin");
  React.useEffect(() => {
    if (session === null || (session && !staff)) {
      const next = window.location.pathname + window.location.search;
      window.location.replace(`/clinic/login?next=${encodeURIComponent(next)}`);
    }
  }, [session, staff]);

  if (!session || !staff) return <ShellSkeleton />;
  const s = session as Session & { role: StaffRole };
  return (
    <LiveProvider enabled={PERMS[s.role].queue}>
      <ShellInner session={s}>{children}</ShellInner>
    </LiveProvider>
  );
}

function ShellInner({ session, children }: { session: Session & { role: StaffRole }; children: React.ReactNode }) {
  const t = useTranslations("clinic");
  const router = useRouter();
  const pathname = usePathname();
  const perms = PERMS[session.role];
  const alerts = useApi<{ alerts: QueueAlert[] }>(perms.queue ? "/api/alerts?status=all" : null);
  const roster = useApi<{ mothers: RosterMother[] }>(perms.mothers ? "/api/clinic/mothers" : null);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [pageCommands, setPageCommands] = React.useState<CommandGroup[]>([]);
  const [fresh, setFresh] = React.useState<Set<string>>(new Set());

  /* ---- live: refetch queue (debounced), toast crisis flags ---- */
  const refetchTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleRefetch = React.useCallback(
    (rosterToo = false) => {
      if (refetchTimer.current) clearTimeout(refetchTimer.current);
      refetchTimer.current = setTimeout(() => {
        void alerts.refetch();
        if (rosterToo) void roster.refetch();
      }, 250);
    },
    [alerts, roster],
  );
  useLiveEvent((e) => {
    if (e.type === "alert.created") {
      scheduleRefetch(true);
      setFresh((f) => new Set(f).add(e.alertId));
      setTimeout(
        () =>
          setFresh((f) => {
            const n = new Set(f);
            n.delete(e.alertId);
            return n;
          }),
        9000,
      );
      if (e.kind === "hard_crisis") {
        toast(t("live.crisisToast"), {
          description: t("live.crisisToastBody"),
          duration: 12_000,
          icon: <KindGlyph kind="hard_crisis" size={12} />,
          action: { label: t("live.open"), onClick: () => router.push(`/clinic?m=${e.motherId}`) },
        });
      }
    } else if (e.type === "alert.updated") scheduleRefetch();
    else if (e.type === "score.updated" || e.type === "checkin.created") scheduleRefetch(true);
    else if (e.type === "demo.tick") scheduleRefetch(true);
  });

  /* ---- global keys: ⌘K, ?, G then Q/M/C/A ---- */
  React.useEffect(() => {
    let gAt = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (e.defaultPrevented || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("[role=dialog]")) return;
      if (e.key === "?") {
        e.preventDefault();
        setHelpOpen(true);
        return;
      }
      if (e.key === "/") {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "g") {
        gAt = Date.now();
        return;
      }
      if (Date.now() - gAt < 900) {
        const to = { q: "/clinic", m: "/clinic/mothers", c: "/clinic/cohort", a: "/clinic/audit" }[k];
        if (to) {
          e.preventDefault();
          router.push(to);
        }
        gAt = 0;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const activeCount = (alerts.data?.alerts ?? []).filter((a) => isActive(a.status)).length;
  const crisisCount = (alerts.data?.alerts ?? []).filter((a) => a.kind === "hard_crisis" && a.status === "open").length;

  const nav = [
    perms.queue && { href: "/clinic", label: t("nav.queue"), icon: Inbox, keys: ["G", "Q"], count: activeCount, urgent: crisisCount },
    perms.mothers && { href: "/clinic/mothers", label: t("nav.mothers"), icon: Users, keys: ["G", "M"] },
    perms.cohort && { href: "/clinic/cohort", label: t("nav.cohort"), icon: BarChart3, keys: ["G", "C"] },
    perms.audit && { href: "/clinic/audit", label: t("nav.audit"), icon: ShieldCheck, keys: ["G", "A"] },
  ].filter(Boolean) as Array<{ href: string; label: string; icon: typeof Inbox; keys: string[]; count?: number; urgent?: number }>;

  const signOut = async () => {
    await fetch("/api/auth/demo", { method: "DELETE" }).catch(() => {});
    window.location.assign("/clinic/login");
  };

  /* ---- ⌘K groups ---- */
  const groups: CommandGroup[] = React.useMemo(() => {
    const go: CommandItem[] = nav.map((n) => ({
      id: `go-${n.href}`,
      label: t("palette.goTo", { page: n.label }),
      icon: <n.icon />,
      shortcut: n.keys,
      onSelect: () => router.push(n.href),
    }));
    const filters: CommandItem[] = perms.queue
      ? (["hard_crisis", "elevated", "drift", "watch"] as AlertKind[]).map((k) => ({
          id: `filter-${k}`,
          label: t("palette.filterKind", { kind: t(`kinds.${k}`) }),
          icon: <KindGlyph kind={k} size={10} />,
          keywords: ["filter", "tier", k],
          onSelect: () => router.push(`/clinic?kind=${k}`),
        }))
      : [];
    const mothers: CommandItem[] = (roster.data?.mothers ?? []).slice(0, 200).map((m) => ({
      id: `m-${m.id}`,
      label: m.name,
      hint: `${m.pseudoId} · ${LOCALE_SHORT[m.locale] ?? m.locale} · ${t("common.weeksShort", { n: m.weeksPostpartum })}`,
      keywords: [m.pseudoId, m.region, m.locale],
      icon: m.topAlertKind ? <KindGlyph kind={m.topAlertKind} size={10} /> : <Users />,
      onSelect: () => router.push(`/clinic/m/${m.id}`),
    }));
    const sys: CommandItem[] = [
      { id: "help", label: t("palette.shortcuts"), icon: <Keyboard />, shortcut: ["?"], onSelect: () => setHelpOpen(true) },
      { id: "signout", label: t("shell.signOut"), icon: <LogOut />, onSelect: signOut },
    ];
    return [
      ...pageCommands,
      { heading: t("palette.navigate"), items: go },
      ...(filters.length ? [{ heading: t("palette.filter"), items: filters }] : []),
      ...(mothers.length ? [{ heading: t("palette.mothers"), items: mothers }] : []),
      { heading: t("palette.system"), items: sys },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageCommands, roster.data, perms.queue, t, router, nav.length]);

  const value: ConsoleCtx = {
    session,
    perms,
    alerts,
    roster,
    fresh,
    openPalette: () => setPaletteOpen(true),
    setPageCommands,
  };

  return (
    <Ctx.Provider value={value}>
      <div className="flex h-dvh overflow-hidden bg-bg text-[13px] leading-5 text-ink">
        {/* ---------------- sidebar ---------------- */}
        <aside className="hidden w-[232px] shrink-0 flex-col border-r border-border bg-[#0d0d12] md:flex" aria-label={t("shell.sidebar")}>
          <div className="flex h-12 items-center gap-2.5 px-4">
            <LogoMark size={20} />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold tracking-[-0.01em]">MindMom</div>
              <div className="truncate text-[11px] text-ink-subtle">{t("shell.console")}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="mx-3 mb-2 flex h-8 items-center gap-2 rounded-[7px] bg-surface px-2.5 text-[12.5px] text-ink-subtle ring-1 ring-inset ring-border transition-colors hover:text-ink-muted hover:ring-border-strong/50"
          >
            <Search className="size-3.5" aria-hidden />
            <span className="flex-1 text-left">{t("shell.searchShort")}</span>
            <Kbd className="h-4 px-1 text-[10px]">⌘K</Kbd>
          </button>
          <nav className="flex flex-col gap-px px-2 py-1">
            {nav.map((n) => {
              const active = n.href === "/clinic" ? pathname === "/clinic" || pathname.startsWith("/clinic/m/") : pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex h-8 items-center gap-2.5 rounded-[7px] px-2.5 text-[13px] transition-colors",
                    active ? "bg-ink/[0.07] text-ink" : "text-ink-muted hover:bg-ink/[0.04] hover:text-ink",
                  )}
                >
                  <n.icon className={cn("size-4", active ? "text-ink" : "text-ink-subtle group-hover:text-ink-muted")} aria-hidden />
                  <span className="flex-1 truncate">{n.label}</span>
                  {!!n.urgent && (
                    <span className="grid h-[18px] min-w-[18px] place-items-center rounded-[5px] bg-tier-urgent-soft px-1 font-mono text-[10.5px] font-semibold text-tier-urgent ring-1 ring-inset ring-tier-urgent/30">
                      {n.urgent}
                    </span>
                  )}
                  {n.count != null && n.count > 0 && <span className="font-mono text-[11px] text-ink-subtle tabular">{n.count}</span>}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto flex flex-col gap-3 p-3">
            <div className="rounded-[8px] bg-surface/60 p-2.5 text-[11.5px] leading-[1.45] text-ink-subtle ring-1 ring-inset ring-border">
              <div className="mb-1.5 flex items-center gap-1.5 font-medium text-ink-muted">
                <Keyboard className="size-3.5" aria-hidden /> {t("shell.keys")}
              </div>
              <KeyRow keys={["J", "K"]} label={t("keys.move")} />
              <KeyRow keys={["↵"]} label={t("keys.open")} />
              <KeyRow keys={["A"]} label={t("keys.ack")} />
              <KeyRow keys={["R"]} label={t("keys.review")} />
              <KeyRow keys={["E"]} label={t("keys.escalate")} />
              <button type="button" onClick={() => setHelpOpen(true)} className="mt-1 text-ink-muted underline-offset-2 hover:text-ink hover:underline">
                {t("shell.allShortcuts")} <Kbd className="ml-1 h-4 min-w-4 px-1 text-[10px]">?</Kbd>
              </button>
            </div>
            <div className="flex items-center gap-2.5 rounded-[8px] px-1 py-1">
              <span className="grid size-7 place-items-center rounded-full bg-accent-soft font-medium text-[11px] text-accent-soft-ink">
                {(session.name ?? session.role).slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-[12.5px] text-ink">{session.name ?? t(`roles.${session.role}`)}</div>
                <div className="truncate text-[11px] text-ink-subtle">{t(`roles.${session.role}`)}</div>
              </div>
              <button
                type="button"
                onClick={signOut}
                aria-label={t("shell.signOut")}
                title={t("shell.signOut")}
                className="grid size-7 place-items-center rounded-[6px] text-ink-subtle hover:bg-ink/[0.06] hover:text-ink"
              >
                <LogOut className="size-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* ---------------- main ---------------- */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-4">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex h-8 w-full max-w-[420px] items-center gap-2 rounded-[7px] px-2.5 text-[12.5px] text-ink-subtle ring-1 ring-inset ring-border transition-colors hover:bg-surface hover:text-ink-muted"
              aria-label={t("search")}
            >
              <Search className="size-3.5" aria-hidden />
              <span className="flex-1 truncate text-left">{t("search")}</span>
              <span className="flex gap-0.5">
                <Kbd className="h-4 min-w-4 px-1 text-[10px]">
                  <CommandIcon className="size-2.5" />
                </Kbd>
                <Kbd className="h-4 min-w-4 px-1 text-[10px]">K</Kbd>
              </span>
            </button>
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden items-center gap-1.5 rounded-[6px] px-2 py-0.5 text-[11.5px] text-ink-subtle ring-1 ring-inset ring-border lg:inline-flex">
                <Activity className="size-3" aria-hidden />
                {t("shell.prototype")}
              </span>
              {perms.queue && <LiveIndicator />}
            </div>
          </header>
          <main id="main" className="min-h-0 flex-1 overflow-hidden">
            {children}
          </main>
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        groups={groups}
        placeholder={t("search")}
        emptyText={t("palette.empty")}
        footer={
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> {t("palette.footerMove")}
            </span>
            <span className="flex items-center gap-1">
              <Kbd>↵</Kbd> {t("palette.footerSelect")}
            </span>
          </span>
        }
      />
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </Ctx.Provider>
  );
}

function KeyRow({ keys, label }: { keys: string[]; label: string }) {
  return (
    <div className="flex items-center justify-between gap-2 py-[1px]">
      <span>{label}</span>
      <span className="flex gap-0.5">
        {keys.map((k) => (
          <Kbd key={k} className="h-4 min-w-4 px-1 text-[10px]">
            {k}
          </Kbd>
        ))}
      </span>
    </div>
  );
}

const LIVE_STYLE: Record<LiveStatus, { dot: string; text: string }> = {
  live: { dot: "bg-tier-low shadow-[0_0_0_3px_color-mix(in_oklab,var(--mm-tier-low)_22%,transparent)]", text: "text-ink-muted" },
  connecting: { dot: "bg-tier-watch motion-safe:animate-pulse", text: "text-ink-subtle" },
  reconnecting: { dot: "bg-tier-watch motion-safe:animate-pulse", text: "text-tier-watch" },
  offline: { dot: "bg-ink-subtle", text: "text-ink-subtle" },
};

export function LiveIndicator() {
  const t = useTranslations("clinic");
  const { status } = useLive();
  const s = LIVE_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-2 text-[12px]", s.text)} role="status" aria-live="polite" data-live={status}>
      <span aria-hidden className={cn("size-2 rounded-full", s.dot)} />
      {t(`shell.live.${status}`)}
    </span>
  );
}

function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useTranslations("clinic");
  const rows: Array<[string[], string]> = [
    [["⌘", "K"], t("keys.palette")],
    [["/"], t("keys.search")],
    [["J"], t("keys.down")],
    [["K"], t("keys.up")],
    [["↵"], t("keys.open")],
    [["Esc"], t("keys.close")],
    [["A"], t("keys.ack")],
    [["R"], t("keys.review")],
    [["E"], t("keys.escalate")],
    [["G", "Q"], t("keys.goQueue")],
    [["G", "M"], t("keys.goMothers")],
    [["G", "C"], t("keys.goCohort")],
    [["G", "A"], t("keys.goAudit")],
    [["?"], t("keys.help")],
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={t("shell.shortcutsTitle")} size="sm" className="!p-5 [&_h2]:!font-sans [&_h2]:!text-[15px] [&_h2]:!font-semibold">
      <ul className="divide-y divide-border text-[13px]">
        {rows.map(([keys, label]) => (
          <li key={label} className="flex items-center justify-between py-2">
            <span className="text-ink-muted">{label}</span>
            <span className="flex gap-1">
              {keys.map((k) => (
                <Kbd key={k}>{k}</Kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex h-dvh bg-bg" aria-busy>
      <div className="hidden w-[232px] border-r border-border bg-[#0d0d12] md:block" />
      <div className="flex-1">
        <div className="h-12 border-b border-border" />
      </div>
      <span role="status" className="sr-only">
        Loading
      </span>
    </div>
  );
}

/** Page header used by every console view. */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-[52px] items-center gap-4 border-b border-border px-5", className)}>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h1>
        {subtitle && <p className="truncate text-[12px] text-ink-subtle">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/** "Not for your role" state (403 with a valid staff session). */
export function NotForRole() {
  const t = useTranslations("clinic");
  const { session } = useConsole();
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div className="max-w-sm">
        <ShieldCheck className="mx-auto mb-4 size-8 text-ink-subtle" aria-hidden />
        <h2 className="text-[15px] font-semibold">{t("shell.notForRole")}</h2>
        <p className="mt-1.5 text-[13px] text-ink-muted">{t("shell.notForRoleBody", { role: t(`roles.${session.role}`) })}</p>
        <Link href="/clinic/login" className="mt-4 inline-block text-[13px] text-accent hover:underline">
          {t("shell.switchRole")}
        </Link>
      </div>
    </div>
  );
}
