"use client";

import type { ActionType, AlertKind } from "@mindmom/shared";
import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { Check, CheckCheck, ChevronDown, ChevronsUp, ExternalLink, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "../ui/cn";
import { EmptyState } from "../ui/empty-state";
import { Kbd } from "../ui/kbd";
import { LoadingAnnouncer, Skeleton } from "../ui/skeleton";
import { toast } from "../ui/toaster";
import { postAction, type AlertStatus, type QueueAlert } from "./api";
import { KIND_ORDER, LOCALE_SHORT, ago, isActive, triggerSummary, type T } from "./format";
import { useNow } from "./live";
import { MotherDetail } from "./mother-detail";
import { CButton, ErrorBlock, KindGlyph, SlaChip, StatusPill, isTypingTarget } from "./primitives";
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
  const { alerts, perms, fresh, setPageCommands } = useConsole();
  const now = useNow(15_000);
  const reduce = useReducedMotion();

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
  const [lang, setLang] = React.useState<string>("");
  const [region, setRegion] = React.useState<string>("");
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

  const languages = React.useMemo(() => [...new Set(all.map((a) => a.mother.locale))].sort(), [all]);
  const regions = React.useMemo(() => [...new Set(all.map((a) => a.mother.region))].sort(), [all]);

  const statusFiltered = React.useMemo(
    () => all.filter((a) => (status === "all" ? true : status === "open" ? a.status === "open" : isActive(a.status))),
    [all, status],
  );
  const counts = React.useMemo(() => {
    const c: Record<AlertKind, number> = { hard_crisis: 0, elevated: 0, drift: 0, watch: 0 };
    for (const a of statusFiltered) c[a.kind] += 1;
    return c;
  }, [statusFiltered]);

  const rows = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return statusFiltered.filter(
      (a) =>
        (kinds.size === 0 || kinds.has(a.kind)) &&
        (!lang || a.mother.locale === lang) &&
        (!region || a.mother.region === region) &&
        (!needle ||
          a.mother.name.toLowerCase().includes(needle) ||
          a.mother.pseudoId.toLowerCase().includes(needle) ||
          triggerSummary(a, t).toLowerCase().includes(needle)),
    );
  }, [statusFiltered, kinds, lang, region, q, t]);

  /* ---------------- selection ---------------- */
  const [selId, setSelId] = React.useState<string | null>(null);
  const selIndex = Math.max(0, rows.findIndex((r) => r.id === selId));
  const selected = rows[selIndex] ?? null;
  const lastIndex = React.useRef(0);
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
        setPanel(null);
        return;
      }
      if (!rows.length) return;
      const k = e.key.toLowerCase();
      if (k === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        const r = rows[Math.min(rows.length - 1, selIndex + 1)]!;
        setSelId(r.id);
        if (panelMother) setPanel(r.mother.id);
      } else if (k === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        const r = rows[Math.max(0, selIndex - 1)]!;
        setSelId(r.id);
        if (panelMother) setPanel(r.mother.id);
      } else if (e.key === "Enter" && selected) {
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
  }, [rows, selIndex, selected, panelMother, setPanel, act, perms.act, router]);

  const toggleKind = (k: AlertKind) =>
    setKinds((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const anyFilter = kinds.size > 0 || !!lang || !!region || !!q || status !== "active";
  const clearFilters = () => {
    setKinds(new Set());
    setLang("");
    setRegion("");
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
          subtitle={
            alerts.data
              ? tr("queueView.subtitle", { count: activeTotal, crisis: openCrisis })
              : tr("states.loading")
          }
          actions={
            alerts.refreshing ? (
              <span className="text-[11.5px] text-ink-subtle" aria-live="polite">
                {tr("states.syncing")}
              </span>
            ) : null
          }
        />

        {/* ---- filter bar ---- */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-5 py-2">
          <div className="relative mr-1">
            <Search aria-hidden className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-ink-subtle" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr("queueView.filterPlaceholder")}
              aria-label={tr("queueView.filterPlaceholder")}
              className="h-7 w-[200px] rounded-[7px] bg-surface pl-7 pr-7 text-[12.5px] text-ink ring-1 ring-inset ring-border placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-focus"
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
          {KIND_ORDER.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kinds.has(k)}
              onClick={() => toggleKind(k)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-[7px] px-2 text-[12.5px] ring-1 ring-inset transition-colors",
                kinds.has(k) ? "bg-ink/[0.08] text-ink ring-border-strong/70" : "text-ink-muted ring-border hover:bg-ink/[0.04] hover:text-ink",
              )}
            >
              <KindGlyph kind={k} size={10} />
              {tr(`kindsShort.${k}`)}
              <span className="font-mono text-[11px] text-ink-subtle tabular">{counts[k]}</span>
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden />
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
          <MiniSelect
            label={tr("queueView.language")}
            value={lang}
            onChange={setLang}
            options={[{ value: "", label: tr("queueView.anyLanguage") }, ...languages.map((l) => ({ value: l, label: LOCALE_SHORT[l] ?? l }))]}
          />
          <MiniSelect
            label={tr("queueView.region")}
            value={region}
            onChange={setRegion}
            options={[{ value: "", label: tr("queueView.anyRegion") }, ...regions.map((r) => ({ value: r, label: tr(`region.${r}`) }))]}
          />
          {anyFilter && (
            <CButton variant="ghost" size="sm" onClick={clearFilters} icon={<X />}>
              {tr("queueView.clear")}
            </CButton>
          )}
        </div>

        {/* ---- column header ---- */}
        <div
          className="hidden h-8 shrink-0 items-center gap-3 border-b border-border bg-bg px-5 text-[11px] font-medium uppercase tracking-[0.06em] text-ink-subtle @2xl:flex"
          aria-hidden
        >
          <span className="w-6" />
          <span className="w-[180px] shrink-0">{tr("queueView.colMother")}</span>
          <span className="min-w-0 flex-1">{tr("queueView.colTrigger")}</span>
          <span className="hidden w-12 shrink-0 @5xl:block">{tr("queueView.colWeeks")}</span>
          <span className="hidden w-9 shrink-0 @5xl:block">{tr("queueView.colLang")}</span>
          <span className="w-10 shrink-0 text-right">{tr("queueView.colAge")}</span>
          <span className="w-[150px] shrink-0">{tr("queueView.colSla")}</span>
          <span className="hidden w-[104px] shrink-0 @4xl:block">{tr("queueView.colStatus")}</span>
          <span className="hidden w-[140px] shrink-0 @6xl:block">{tr("queueView.colLast")}</span>
        </div>

        {/* ---- rows ---- */}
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
                className="py-20 [&_h3]:font-sans [&_h3]:text-[17px] [&_h3]:font-semibold"
                visual={<CheckCheck className="text-tier-low" />}
                title={tr("queueView.emptyTitle")}
                description={tr("queueView.emptyBody")}
              />
            )
          ) : (
            <ul className="pb-16">
              <AnimatePresence initial={false}>
                {rows.map((a) => (
                  <motion.li
                    key={a.id}
                    layout={reduce ? false : "position"}
                    initial={reduce ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, transition: { duration: 0.18 } }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <QueueRow
                      a={a}
                      t={t}
                      now={now}
                      selected={a.id === selected?.id}
                      inPanel={a.mother.id === panelMother}
                      fresh={fresh.has(a.id)}
                      onSelect={() => {
                        setSelId(a.id);
                        setPanel(a.mother.id);
                      }}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>

        {/* ---- footer key hints ---- */}
        <div className="hidden h-8 shrink-0 items-center gap-4 border-t border-border px-5 text-[11.5px] text-ink-subtle @xl:flex">
          <Hint keys={["J", "K"]} label={tr("keys.move")} />
          <Hint keys={["↵"]} label={tr("keys.open")} />
          <Hint keys={["A"]} label={tr("keys.ack")} />
          <Hint keys={["R"]} label={tr("keys.review")} />
          <Hint keys={["E"]} label={tr("keys.escalate")} />
          <span className="ml-auto tabular">
            {rows.length ? tr("queueView.position", { i: selIndex + 1, n: rows.length }) : ""}
          </span>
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
            onClose={() => setPanel(null)}
          />
        </div>
      )}
    </div>
  );
}

function QueueRow({
  a,
  t,
  now,
  selected,
  inPanel,
  fresh,
  onSelect,
}: {
  a: QueueAlert;
  t: T;
  now: number;
  selected: boolean;
  inPanel: boolean;
  fresh: boolean;
  onSelect: () => void;
}) {
  const tr = useTranslations("clinic");
  const crisis = a.kind === "hard_crisis";
  const reviewed = a.status === "reviewed";
  return (
    <div
      role="option"
      aria-selected={selected}
      data-row={a.id}
      data-kind={a.kind}
      data-status={a.status}
      data-fresh={fresh || undefined}
      tabIndex={-1}
      onClick={onSelect}
      className={cn(
        "group relative flex h-10 cursor-pointer items-center gap-3 border-b border-border/60 px-5 text-[13px] transition-colors",
        selected ? "bg-ink/[0.055]" : "hover:bg-ink/[0.03]",
        inPanel && "bg-ink/[0.07]",
        crisis && a.status === "open" && "bg-[linear-gradient(90deg,color-mix(in_oklab,var(--mm-tier-urgent)_9%,transparent),transparent_42%)]",
        reviewed && "opacity-60",
        fresh && "mm-attention",
      )}
    >
      {/* selection rail */}
      <span
        aria-hidden
        className={cn("absolute inset-y-0 left-0 w-[2px] transition-colors", selected ? (crisis ? "bg-tier-urgent" : "bg-accent") : "bg-transparent")}
      />
      <KindGlyph kind={a.kind} size={12} className="!size-6" />
      <div className="flex w-[180px] shrink-0 items-baseline gap-2 overflow-hidden">
        <span className={cn("truncate font-medium", crisis ? "text-ink" : "text-ink")}>{a.mother.name}</span>
        <span className="truncate font-mono text-[11px] text-ink-subtle">{a.mother.pseudoId.replace(/^mm_/, "")}</span>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className={cn("truncate", crisis ? "font-medium text-tier-urgent" : "text-ink-muted")}>{triggerSummary(a, t)}</span>
        {(a.trigger?.repeats?.length ?? 0) > 0 && (
          <span className="shrink-0 rounded-[4px] px-1 font-mono text-[10.5px] text-ink-subtle ring-1 ring-inset ring-border">
            ×{(a.trigger!.repeats!.length ?? 0) + 1}
          </span>
        )}
      </div>
      <span className="hidden w-12 shrink-0 font-mono text-[12px] text-ink-muted tabular @5xl:block">{tr("common.weeksShort", { n: a.mother.weeksPostpartum })}</span>
      <span className="hidden w-9 shrink-0 font-mono text-[11.5px] text-ink-muted @5xl:block">{LOCALE_SHORT[a.mother.locale] ?? a.mother.locale}</span>
      <span className="w-10 shrink-0 text-right font-mono text-[12px] text-ink-subtle tabular" title={new Date(a.createdAt).toLocaleString()}>
        {ago(a.createdAt, now)}
      </span>
      <span className="w-[150px] shrink-0">
        <SlaChip kind={a.kind} status={a.status} createdAt={a.createdAt} slaDueAt={a.slaDueAt} now={now} />
      </span>
      <span className="hidden w-[104px] shrink-0 @4xl:block">
        <StatusPill status={a.status} />
      </span>
      <span className="hidden w-[140px] shrink-0 truncate text-[12px] text-ink-subtle @6xl:block">
        {a.lastAction ? `${tr(`actionsPast.${a.lastAction.type}`)} · ${ago(a.lastAction.at, now)}` : "—"}
      </span>
    </div>
  );
}

function Hint({ keys, label }: { keys: string[]; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      {keys.map((k) => (
        <Kbd key={k} className="h-4 min-w-4 px-1 text-[10px]">
          {k}
        </Kbd>
      ))}
      <span>{label}</span>
    </span>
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
    <label className="relative inline-flex h-7 items-center rounded-[7px] text-[12.5px] text-ink-muted ring-1 ring-inset ring-border hover:bg-ink/[0.04] hover:text-ink">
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
          <Skeleton className="size-6 rounded-[6px]" />
          <Skeleton className="h-3 w-[120px]" />
          <Skeleton className="h-3 flex-1" style={{ maxWidth: `${40 + ((i * 17) % 35)}%` }} />
          <Skeleton className="h-4 w-[110px] rounded-[5px]" />
        </div>
      ))}
    </div>
  );
}

