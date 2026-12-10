"use client";

import type { ActionType, AlertKind } from "@mindmom/shared";
import type { RiskTier } from "@mindmom/shared";
import { Check, CheckCheck, ChevronDown, ChevronsUp, ExternalLink, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "../ui/cn";
import { EmptyState } from "../ui/empty-state";
import { Kbd } from "../ui/kbd";
import { TierChip } from "../ui/chip";
import { LoadingAnnouncer, Skeleton } from "../ui/skeleton";
import { toast } from "../ui/toaster";
import { postAction, type AlertStatus, type QueueAlert } from "./api";
import { KIND_ORDER, ago, isActive, shortDur, triggerSummary, type T } from "./format";
import { useNow } from "./live";
import { MotherDetail } from "./mother-detail";
import { CButton, ErrorBlock, isTypingTarget } from "./primitives";
import { NotForRole, PageHeader, useConsole } from "./shell";
import { isForbidden } from "./api";

type StatusFilter = "active" | "open" | "all";

const ACTION_STATUS: Partial<Record<ActionType, AlertStatus>> = {
  acknowledge: "acknowledged",
  escalate: "escalated",
  mark_reviewed: "reviewed",
};

export function TriageQueue() {
  const t = useTranslations("clinic") as unknown as T;
  const tr = useTranslations("clinic");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { alerts, perms, setPageCommands } = useConsole();
  const now = useNow(15_000);

  /* ---------------- filters (URL-synced for kind + open panel) ---------------- */
  const [kinds, setKinds] = React.useState<Set<AlertKind>>(() => {
    const k = params.get("kind");
    return new Set(k ? (k.split(",").filter((x) => KIND_ORDER.includes(x as AlertKind)) as AlertKind[]) : []);
  });
  React.useEffect(() => {
    const k = params.get("kind");
    if (k) setKinds(new Set(k.split(",").filter((x) => KIND_ORDER.includes(x as AlertKind)) as AlertKind[]));
  }, [params]);
  const [status, setStatus] = React.useState<StatusFilter>("active");
  const [q, setQ] = React.useState("");
  const searchRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  const panelMother = params.get("m");
  const setPanel = React.useCallback(
    (motherId: string | null) => {
      const sp = new URLSearchParams(params.toString());
      if (motherId) sp.set("m", motherId);
      else sp.delete("m");
      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  /* ---------------- optimistic overrides ---------------- */
  const [overrides, setOverrides] = React.useState<Record<string, AlertStatus>>({});
  const all = React.useMemo(
    () => (alerts.data?.alerts ?? []).map((a) => (overrides[a.id] ? { ...a, status: overrides[a.id]!, overdue: false } : a)),
    [alerts.data, overrides],
  );
  // drop overrides once the server agrees
  React.useEffect(() => {
    if (!alerts.data) return;
    setOverrides((o) => {
      const next = { ...o };
      let changed = false;
      for (const a of alerts.data!.alerts) {
        if (next[a.id] && next[a.id] === a.status) {
          delete next[a.id];
          changed = true;
        }
      }
      return changed ? next : o;
    });
  }, [alerts.data]);

  const statusFiltered = React.useMemo(
    () => all.filter((a) => (status === "all" ? true : status === "open" ? a.status === "open" : isActive(a.status))),
    [all, status],
  );

  const rows = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = statusFiltered.filter(
      (a) =>
        (kinds.size === 0 || kinds.has(a.kind)) &&
        (!needle ||
          a.mother.name.toLowerCase().includes(needle) ||
          a.mother.pseudoId.toLowerCase().includes(needle) ||
          triggerSummary(a, t).toLowerCase().includes(needle)),
    );
    // crisis-pathway flags always sit on top (stable: server order within each group)
    return [...out.filter((a) => a.kind === "hard_crisis"), ...out.filter((a) => a.kind !== "hard_crisis")];
  }, [statusFiltered, kinds, q, t]);

  /* ---------------- selection ---------------- */
  const [selId, setSelId] = React.useState<string | null>(null);
  const selIndex = Math.max(0, rows.findIndex((r) => r.id === selId));
  const selected = rows[selIndex] ?? null;
  const lastIndex = React.useRef(0);
  const closePanel = React.useCallback(() => {
    setPanel(null);
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
  }, [setPanel]);
  React.useEffect(() => {
    if (!rows.length) return;
    if (!selId || !rows.some((r) => r.id === selId)) {
      // keep the cursor at the same position when the selected row leaves the list
      setSelId(rows[Math.min(lastIndex.current, rows.length - 1)]!.id);
    }
  }, [rows, selId]);
  lastIndex.current = selIndex;

  // keep the selected row in view
  React.useEffect(() => {
    if (!selected) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-row="${selected.id}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  /* ---------------- actions ---------------- */
  const act = React.useCallback(
    async (a: QueueAlert, type: ActionType) => {
      if (!perms.act) return;
      const next = ACTION_STATUS[type];
      if (next) setOverrides((o) => ({ ...o, [a.id]: next }));
      try {
        await postAction(a.id, type);
        toast.success(tr(`actionsPast.${type}`), { description: `${a.mother.name} · ${a.mother.pseudoId}` });
        void alerts.refetch();
      } catch (e) {
        setOverrides((o) => {
          const n = { ...o };
          delete n[a.id];
          return n;
        });
        toast.error(tr("states.actionFailed"), { description: String((e as Error).message) });
      }
    },
    [alerts, perms.act, tr],
  );

  /* ---------------- ⌘K: actions on the selected flag ---------------- */
  const actRef = React.useRef(act);
  actRef.current = act;
  const setPanelRef = React.useRef(setPanel);
  setPanelRef.current = setPanel;
  const selKey = selected ? `${selected.id}:${selected.status}` : "";
  const selRef = React.useRef(selected);
  selRef.current = selected;
  React.useEffect(() => {
    const selected = selRef.current;
    if (!selected) {
      setPageCommands([]);
      return;
    }
    const act = (a: QueueAlert, type: ActionType) => actRef.current(a, type);
    const setPanel = (id: string) => setPanelRef.current(id);
    const name = selected.mother.name;
    const items = [
      { id: "sel-open", label: tr("palette.openMother", { name }), icon: <ExternalLink />, shortcut: ["↵"], onSelect: () => setPanel(selected.mother.id) },
      ...(perms.act && isActive(selected.status)
        ? [
            { id: "sel-review", label: tr("palette.markReviewed", { name }), icon: <CheckCheck />, shortcut: ["R"], onSelect: () => void act(selected, "mark_reviewed") },
            ...(selected.status === "open"
              ? [{ id: "sel-ack", label: tr("palette.acknowledge", { name }), icon: <Check />, shortcut: ["A"], onSelect: () => void act(selected, "acknowledge") }]
              : []),
            ...(selected.status !== "escalated"
              ? [{ id: "sel-esc", label: tr("palette.escalate", { name }), icon: <ChevronsUp />, shortcut: ["E"], onSelect: () => void act(selected, "escalate") }]
              : []),
          ]
        : []),
    ];
    setPageCommands([{ heading: tr("palette.selected"), items }]);
  }, [selKey, perms.act, setPageCommands, tr]);
  React.useEffect(() => () => setPageCommands([]), [setPageCommands]);

  /* ---------------- keyboard ---------------- */
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("[role=dialog]")) return;
      if (e.key === "Escape" && isTypingTarget(e)) {
        (e.target as HTMLElement).blur();
        return;
      }
      if (isTypingTarget(e)) return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (e.key === "Escape" && panelMother) {
        e.preventDefault();
        closePanel();
        return;
      }
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target?.closest("button, a[href], summary")) return;
      if (!rows.length) return;
      const k = e.key.toLowerCase();
      const down = k === "j" || e.key === "ArrowDown";
      const up = k === "k" || e.key === "ArrowUp";
      if (down || up) {
        e.preventDefault();
        const r = rows[Math.max(0, Math.min(rows.length - 1, selIndex + (down ? 1 : -1)))]!;
        setSelId(r.id);
        if (target && listRef.current?.contains(target)) {
          listRef.current.querySelector<HTMLElement>(`[data-row="${r.id}"]`)?.focus();
        }
        if (panelMother) setPanel(r.mother.id);
      } else if ((e.key === "Enter" || (e.key === " " && target?.matches("[data-row]"))) && selected) {
        e.preventDefault();
        if (e.shiftKey) router.push(`/clinic/m/${selected.mother.id}`);
        else setPanel(selected.mother.id);
      } else if (selected && perms.act && isActive(selected.status)) {
        if (k === "r") {
          e.preventDefault();
          void act(selected, "mark_reviewed");
        } else if (k === "a" && selected.status === "open") {
          e.preventDefault();
          void act(selected, "acknowledge");
        } else if (k === "e" && selected.status !== "escalated") {
          e.preventDefault();
          void act(selected, "escalate");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, selIndex, selected, panelMother, setPanel, closePanel, act, perms.act, router]);

  const kindValue = kinds.size === 1 ? [...kinds][0]! : "";
  const anyFilter = kinds.size > 0 || !!q || status !== "active";
  const clearFilters = () => {
    setKinds(new Set());
    setQ("");
    setStatus("active");
    if (params.get("kind")) {
      const sp = new URLSearchParams(params.toString());
      sp.delete("kind");
      router.replace(sp.toString() ? `${pathname}?${sp}` : pathname, { scroll: false });
    }
  };

  if (alerts.error && isForbidden(alerts.error)) return <NotForRole />;

  const activeTotal = all.filter((a) => isActive(a.status)).length;
  const openCrisis = all.filter((a) => a.kind === "hard_crisis" && a.status === "open").length;

  return (
    <div className="flex h-full min-h-0">
      {/* ================= list ================= */}
      <div
        className={cn(
          "@container flex min-h-0 min-w-0 flex-col",
          panelMother ? "w-[44%] min-w-[440px] max-w-[640px] border-r border-border" : "flex-1",
        )}
      >
        <PageHeader
          title={tr("queueView.title")}
          subtitle={alerts.data ? tr("queueView.subtitle", { count: activeTotal, crisis: openCrisis }) : tr("states.loading")}
          actions={
            alerts.refreshing ? (
              <span className="text-[12px] text-ink-subtle" aria-live="polite">
                {tr("states.syncing")}
              </span>
            ) : null
          }
        />

        {/* ---- one compact filter row: search · kind · status ---- */}
        <div className="flex items-center gap-2 border-b border-border px-5 py-2">
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr("queueView.filterPlaceholder")}
              aria-label={tr("queueView.filterPlaceholder")}
              className="h-7 w-[220px] rounded-[7px] bg-transparent pl-7 pr-7 text-[12px] text-ink ring-1 ring-inset ring-border placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-focus"
            />
            {q ? (
              <button
                type="button"
                aria-label={tr("queueView.clearSearch")}
                onClick={() => setQ("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            ) : (
              <Kbd className="pointer-events-none absolute right-1.5 top-1/2 h-4 min-w-4 -translate-y-1/2 px-1 text-[10px]">/</Kbd>
            )}
          </div>
          <MiniSelect
            label={tr("queueView.kind")}
            value={kindValue}
            onChange={(v) => setKinds(new Set(v ? [v as AlertKind] : []))}
            options={[{ value: "", label: tr("queueView.anyKind") }, ...KIND_ORDER.map((k) => ({ value: k, label: tr(`kindsShort.${k}`) }))]}
          />
          <MiniSelect
            label={tr("queueView.status")}
            value={status}
            onChange={(v) => setStatus(v as StatusFilter)}
            options={[
              { value: "active", label: tr("queueView.statusActive") },
              { value: "open", label: tr("queueView.statusOpen") },
              { value: "all", label: tr("queueView.statusAll") },
            ]}
          />
          {anyFilter && (
            <CButton variant="ghost" size="sm" onClick={clearFilters}>
              {tr("queueView.clear")}
            </CButton>
          )}
          <span className="ml-auto text-[12px] text-ink-subtle tabular">
            {rows.length ? tr("queueView.position", { i: selIndex + 1, n: rows.length }) : ""}
          </span>
        </div>

        {/* ---- table ---- */}
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto" role="listbox" aria-label={tr("queueView.title")} data-testid="queue">
          {alerts.loading && !alerts.data ? (
            <QueueSkeleton />
          ) : alerts.error && !alerts.data ? (
            <div className="p-5">
              <ErrorBlock title={tr("states.loadFailed")} detail={alerts.error.message} onRetry={() => void alerts.refetch()} />
            </div>
          ) : rows.length === 0 ? (
            anyFilter && statusFiltered.length > 0 ? (
              <EmptyState
                className="py-16 [&_h3]:font-sans [&_h3]:text-[15px] [&_h3]:font-semibold"
                visual={<Search />}
                title={tr("queueView.noMatch")}
                description={tr("queueView.noMatchBody")}
                action={<CButton onClick={clearFilters}>{tr("queueView.clear")}</CButton>}
              />
            ) : (
              <EmptyState
                className="py-20 [&_h3]:font-sans [&_h3]:text-[15px] [&_h3]:font-semibold"
                visual={<CheckCheck className="text-ink-subtle" />}
                title={tr("queueView.emptyTitle")}
                description={tr("queueView.emptyBody")}
              />
            )
          ) : (
            <>
              <div className={cn(COLS, "sticky top-0 z-[1] h-8 border-b border-border bg-bg text-[12px] text-ink-subtle")} aria-hidden>
                <span>{tr("queueView.colMother")}</span>
                <span>{tr("queueView.colReason")}</span>
                <span>{tr("queueView.colTier")}</span>
                <span>{tr("queueView.colWaiting")}</span>
                <span className="hidden @2xl:block">{tr("queueView.colStatus")}</span>
              </div>
              <ul role="presentation" className="pb-16">
                {rows.map((a) => (
                  <li key={a.id} role="presentation">
                    <QueueRow
                      a={a}
                      t={t}
                      now={now}
                      selected={a.id === selected?.id}
                      inPanel={a.mother.id === panelMother}
                      onSelect={() => {
                        setSelId(a.id);
                        setPanel(a.mother.id);
                      }}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {/* ================= detail panel ================= */}
      {panelMother && (
        <div className="min-w-0 flex-1 overflow-hidden bg-bg" data-testid="detail-panel">
          <MotherDetail
            key={panelMother}
            motherId={panelMother}
            variant="panel"
            focusAlertId={selected?.mother.id === panelMother ? selected.id : undefined}
            onClose={closePanel}
          />
        </div>
      )}
    </div>
  );
}

const COLS =
  "grid grid-cols-[minmax(140px,1.1fr)_minmax(0,1.6fr)_112px_96px] @2xl:grid-cols-[minmax(160px,1.1fr)_minmax(0,1.8fr)_128px_120px_120px] items-center gap-4 px-5";

const KIND_TIER: Record<AlertKind, RiskTier> = { hard_crisis: "urgent", elevated: "elevated", drift: "watch", watch: "watch" };

function QueueRow({
  a,
  t,
  now,
  selected,
  inPanel,
  onSelect,
}: {
  a: QueueAlert;
  t: T;
  now: number;
  selected: boolean;
  inPanel: boolean;
  onSelect: () => void;
}) {
  const tr = useTranslations("clinic");
  const crisis = a.kind === "hard_crisis";
  const reviewed = a.status === "reviewed";
  const tier: RiskTier = crisis ? "urgent" : (a.trigger?.tier ?? a.latestScore?.tier ?? KIND_TIER[a.kind]);
  const due = new Date(a.slaDueAt).getTime();
  const overdue = a.status === "open" && now > due;
  return (
    <div
      role="option"
      aria-selected={selected}
      data-row={a.id}
      data-kind={a.kind}
      data-status={a.status}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      className={cn(
        COLS,
        "relative h-11 cursor-pointer border-b border-border/60 text-[13px] focus-visible:outline-offset-[-2px]",
        selected || inPanel ? "bg-ink/[0.06]" : "hover:bg-ink/[0.03]",
        reviewed && "opacity-60",
      )}
    >
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-[2px]", selected ? "bg-accent" : "bg-transparent")} />
      <div className="flex min-w-0 items-baseline gap-2">
        <span className="truncate font-medium text-ink">{a.mother.name}</span>
        {!a.mother.pseudoId.startsWith("mm_cohort") && (
          <span className="truncate font-mono text-[12px] text-ink-subtle">{a.mother.pseudoId.replace(/^mm_/, "")}</span>
        )}
      </div>
      <span className="truncate text-ink-muted">{triggerSummary(a, t)}</span>
      <span className={cn(crisis && "[&>span]:bg-tier-urgent [&>span]:font-semibold [&>span]:!text-[var(--mm-tier-urgent-on)]")} data-crisis={crisis || undefined}>
        <TierChip
          tier={tier}
          size="sm"
          label={crisis ? tr("kindsShort.hard_crisis") : a.kind === "drift" ? tr("kindsShort.drift") : tr(`tiers.${tier}`)}
        />
      </span>
      <span
        className={cn("truncate whitespace-nowrap text-[12px] tabular", overdue ? "font-medium text-tier-urgent" : "text-ink-muted")}
        title={new Date(a.createdAt).toLocaleString()}
        data-overdue={overdue || undefined}
      >
        {ago(a.createdAt, now)}
        {overdue && ` · ${tr("queueView.overdue", { dur: shortDur(now - due) })}`}
      </span>
      <span className="hidden truncate text-[12px] text-ink-muted @2xl:block">{tr(`status.${a.status}`)}</span>
    </div>
  );
}

function MiniSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="relative inline-flex h-7 items-center rounded-[7px] text-[12px] text-ink-muted ring-1 ring-inset ring-border hover:bg-ink/[0.04] hover:text-ink">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-full appearance-none bg-transparent pl-2 pr-6 outline-none [&>option]:bg-surface-raised [&>option]:text-ink"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-1.5 size-3.5 text-ink-subtle" />
    </label>
  );
}

function QueueSkeleton() {
  return (
    <div aria-busy>
      <LoadingAnnouncer label="Loading queue" />
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} className="flex h-10 items-center gap-3 border-b border-border/60 px-5">
          <Skeleton className="h-3 w-[120px]" />
          <Skeleton className="h-3 flex-1" style={{ maxWidth: `${40 + ((i * 17) % 35)}%` }} />
          <Skeleton className="h-4 w-[110px] rounded-[5px]" />
        </div>
      ))}
    </div>
  );
}

