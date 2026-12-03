"use client";

import type { ConsentScopes } from "@mindmom/shared";
import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { BookHeart, ChevronDown, Code2, Languages, MicOff, NotebookPen, ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { LocaleSwitcher } from "@/components/i18n/locale-switcher";
import { LargeTitleHeader } from "@/components/ios/large-title";
import { Sheet } from "@/components/ios/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toaster";
import { ConsentList, SCOPE_ORDER } from "./consent-list";
import { useMom } from "./mom-context";
import { AppMark, HelpPill } from "./shell";
import { KEYS, read, wipeDevice, type LastUpload } from "./store";
import { WearableConnect } from "./wearable-connect";

interface ConsentRecord {
  id: string;
  version: string;
  scopes: ConsentScopes;
  grantedAt: string;
  revokedAt: string | null;
}

const fmtNum = (v: unknown) => (typeof v === "number" ? (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(Math.abs(v) < 1 ? 3 : 2)) : v == null ? "—" : String(v));

export function Privacy() {
  const t = useTranslations("privacy");
  const tf = useTranslations("privacy.fields");
  const tsc = useTranslations("consent.scopes");
  const router = useRouter();
  const reduce = useReducedMotion();
  const { mother, motherId, refresh, discreet, setDiscreet } = useMom();

  const [last, setLast] = React.useState<LastUpload | null>(null);
  const [raw, setRaw] = React.useState(false);
  const [consent, setConsent] = React.useState<ConsentScopes | null>(null);
  const [history, setHistory] = React.useState<ConsentRecord[] | null>(null);
  const [showHistory, setShowHistory] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [delOpen, setDelOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => setLast(read<LastUpload | null>(KEYS.lastUpload, null)), []);
  React.useEffect(() => {
    if (mother?.consent) {
      const { version: _v, ...scopes } = mother.consent;
      void _v;
      setConsent(scopes);
    }
  }, [mother?.consent]);

  const loadHistory = React.useCallback(async () => {
    if (!motherId) return;
    try {
      const r = await fetch(`/api/mothers/${motherId}/consent`, { cache: "no-store" });
      if (r.ok) setHistory(((await r.json()) as { history: ConsentRecord[] }).history);
    } catch {
      /* offline */
    }
  }, [motherId]);
  React.useEffect(() => void loadHistory(), [loadHistory]);

  async function update(key: keyof ConsentScopes, value: boolean) {
    if (!consent || !motherId) return;
    const prev = consent;
    const next = { ...consent, [key]: value };
    setConsent(next);
    setSaving(true);
    try {
      const r = await fetch(`/api/mothers/${motherId}/consent`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(next) });
      if (!r.ok) throw new Error();
      toast.success(value ? t("savedOn", { what: tsc(`${key}.title`) }) : t("savedOff", { what: tsc(`${key}.title`) }));
      void refresh();
      void loadHistory();
    } catch {
      setConsent(prev);
      toast(t("saveError"));
    } finally {
      setSaving(false);
    }
  }

  async function erase() {
    if (!motherId) return;
    setDeleting(true);
    try {
      const r = await fetch(`/api/mothers/${motherId}`, { method: "DELETE" });
      if (!r.ok && r.status !== 404) throw new Error();
      await fetch("/api/auth/demo", { method: "DELETE" }).catch(() => null);
      await wipeDevice();
      router.replace("/mom/goodbye");
    } catch {
      toast(t("deleteError"));
      setDeleting(false);
    }
  }

  const prosodyRows = last?.prosody
    ? Object.entries(last.prosody).map(([k, v]) => [k, Array.isArray(v) ? t("mfcc", { count: v.length }) : fmtNum(v)] as const)
    : [];
  const wearableRows = last?.wearable ? Object.entries(last.wearable).map(([k, v]) => [k, fmtNum(v)] as const) : [];
  const fieldLabel = (k: string) => (tf.has(k) ? tf(k) : k);

  return (
    <div className="pb-32">
      <LargeTitleHeader leading={<AppMark />} trailing={<HelpPill />} title={t("title")} subtitle={t("subtitle")} />

      {/* What left my phone */}
      <section id="left" aria-labelledby="left-h" className="mx-4 scroll-mt-20 overflow-hidden rounded-2xl bg-surface-raised shadow-md ring-1 ring-border/50" data-testid="left-panel">
        <div className="bg-[linear-gradient(160deg,var(--mm-sage-soft),transparent_70%)] p-5">
          <h2 id="left-h" className="font-display text-title-1 text-ink">
            {t("leftTitle")}
          </h2>
          <p className="mt-1 text-subhead text-ink-muted">{t("leftBody")}</p>
          <div className="mt-4 flex items-center gap-3 rounded-lg bg-white/70 px-4 py-3 ring-1 ring-sage/30">
            <MicOff aria-hidden className="size-5 text-sage-ink" />
            <span className="flex-1 text-callout font-medium text-ink">{t("rawAudio")}</span>
            <span className="rounded-pill bg-sage-soft px-2.5 py-1 text-caption font-semibold text-sage-ink">{t("never")}</span>
          </div>
        </div>

        <div className="px-5 pb-5">
          {!last ? (
            <p className="rounded-lg bg-surface-sunken p-4 text-subhead text-ink-muted">{t("nothingYet")}</p>
          ) : (
            <>
              <p className="pt-1 text-footnote text-ink-muted">
                {t("lastSent", { when: new Date(last.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) })}
                {last.queued && ` · ${t("waiting")}`}
              </p>

              <div className="mt-3 flex items-center gap-3 rounded-lg bg-surface-sunken px-4 py-3">
                <NotebookPen aria-hidden className="size-4 text-ink-muted" />
                <span className="flex-1 text-callout text-ink">{t("journalText")}</span>
                <span className="text-subhead text-ink-muted">
                  {!last.textSent ? t("textNotSent") : last.textStored === false ? t("textScreenedOnly") : t("textStored")}
                </span>
              </div>

              <div className="mt-3 rounded-lg bg-surface-sunken px-4 py-3">
                <p className="text-callout text-ink">{t("ratings")}</p>
                <p className="mt-0.5 text-footnote text-ink-muted">{t("ratingsBody")}</p>
              </div>

              {prosodyRows.length > 0 && (
                <KV title={t("voiceVector", { count: prosodyRows.length })} rows={prosodyRows.map(([k, v]) => [fieldLabel(k), String(v)])} />
              )}
              {wearableRows.length > 0 && <KV title={t("wearableVector")} rows={wearableRows.map(([k, v]) => [fieldLabel(k), String(v)])} />}

              <button
                type="button"
                onClick={() => setRaw((r) => !r)}
                aria-expanded={raw}
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-pill px-1 text-subhead font-medium text-accent"
                data-testid="raw-toggle"
              >
                <Code2 aria-hidden className="size-4" /> {raw ? t("hideRaw") : t("showRaw")}
              </button>
              <AnimatePresence initial={false}>
                {raw && (
                  <motion.pre
                    initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    className="max-h-80 overflow-auto rounded-lg bg-[#2a1b2e] p-4 font-mono text-[11.5px] leading-relaxed text-[#f3ece6]"
                  >
                    {JSON.stringify({ prosody: last.prosody, wearable: last.wearable, text: last.textSent ? "(encrypted on server if journal analysis is on)" : null, ...last.ratings }, null, 2)}
                  </motion.pre>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
      </section>

      {/* Choices */}
      <div className="mt-10 px-5">
        <h2 className="font-display text-title-1 text-ink">{t("choicesTitle")}</h2>
        <p className="mt-1 text-subhead text-ink-muted">{t("choicesBody")}</p>
      </div>
      <div className={cn("mt-4 px-4 transition-opacity", saving && "opacity-80")}>
        {consent ? <ConsentList value={consent} onChange={(k, v) => void update(k, v)} /> : <div className="h-64 animate-pulse rounded-lg bg-surface-sunken" />}
      </div>

      {/* history */}
      <div className="mt-4 px-4">
        <button
          type="button"
          onClick={() => setShowHistory((s) => !s)}
          aria-expanded={showHistory}
          className="flex min-h-12 w-full items-center justify-between rounded-lg bg-surface px-4 text-callout font-medium text-ink ring-1 ring-border/70"
        >
          {t("historyTitle")}
          <ChevronDown aria-hidden className={cn("size-4 transition-transform", showHistory && "rotate-180")} />
        </button>
        {showHistory && (
          <ol className="mt-2 flex flex-col gap-2" data-testid="consent-history">
            {(history ?? []).map((h) => {
              const on = SCOPE_ORDER.filter((k) => h.scopes?.[k]);
              return (
                <li key={h.id} className="rounded-lg bg-surface-raised p-4 ring-1 ring-border/60">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-subhead font-medium text-ink">{new Date(h.grantedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
                    <span className={cn("rounded-pill px-2.5 py-0.5 text-caption font-semibold", h.revokedAt ? "bg-surface-sunken text-ink-muted" : "bg-sage-soft text-sage-ink")}>
                      {h.revokedAt ? t("historyReplaced") : t("historyCurrent")}
                    </span>
                  </div>
                  <p className="mt-1 text-footnote text-ink-muted">{on.length ? on.map((k) => tsc(`${k}.title`)).join(" · ") : t("historyNone")}</p>
                  <p className="mt-1 font-mono text-[11px] text-ink-subtle">{t("historyVersion", { v: h.version })}</p>
                </li>
              );
            })}
            {history && !history.length && <li className="text-footnote text-ink-muted">{t("historyEmpty")}</li>}
          </ol>
        )}
      </div>

      {/* wearable */}
      <div className="mt-10">
        <WearableConnect consented={!!consent?.wearable} onEnableConsent={() => void update("wearable", true)} />
      </div>

      {/* settings */}
      <div className="mt-10 px-5">
        <h2 className="font-display text-title-1 text-ink">{t("settingsTitle")}</h2>
      </div>
      <div className="mx-4 mt-4 flex flex-col divide-y divide-border/70 overflow-hidden rounded-xl bg-surface-raised ring-1 ring-border/60">
        <div className="flex items-center gap-3 p-4">
          <span className="grid size-8 place-items-center rounded-[9px] bg-accent-soft text-accent-soft-ink"><BookHeart className="size-[18px]" /></span>
          <div className="flex-1">
            <p id="discreet-l" className="text-callout text-ink">{t("discreet")}</p>
            <p className="text-footnote text-ink-muted">{t("discreetBody")}</p>
          </div>
          <Switch aria-labelledby="discreet-l" checked={discreet} onCheckedChange={setDiscreet} />
        </div>
        <div className="flex flex-col gap-3 p-4">
          <p className="flex items-center gap-3 text-callout text-ink">
            <span className="grid size-8 place-items-center rounded-[9px] bg-lilac-soft text-lilac-ink"><Languages className="size-[18px]" /></span>
            {t("language")}
          </p>
          <LocaleSwitcher variant="full" className="w-full" />
        </div>
      </div>

      {/* delete */}
      <div className="mx-4 mt-10 rounded-xl bg-surface p-5 ring-1 ring-border/70">
        <h2 className="text-headline font-semibold text-ink">{t("deleteTitle")}</h2>
        <p className="mt-1 text-subhead text-ink-muted">{t("deleteIntro")}</p>
        <Button variant="destructive-soft" size="lg" block className="mt-4" leadingIcon={<Trash2 />} onClick={() => setDelOpen(true)} data-testid="delete-open">
          {t("delete")}
        </Button>
      </div>
      <p className="mx-6 mt-4 flex items-start gap-2 text-caption text-ink-muted">
        <ShieldCheck aria-hidden className="mt-0.5 size-3.5 shrink-0" /> {t("footer")}
      </p>

      <Sheet
        open={delOpen}
        onOpenChange={(v) => !deleting && setDelOpen(v)}
        title={t("deleteSheetTitle")}
        description={t("deleteSheetBody")}
        footer={
          <div className="flex flex-col gap-2 pb-2">
            <Button variant="destructive-soft" size="lg" block loading={deleting} onClick={() => void erase()} data-testid="delete-confirm">
              {t("deleteConfirm")}
            </Button>
            <Button variant="ghost" size="lg" block onClick={() => setDelOpen(false)} disabled={deleting}>
              {t("keepMyData")}
            </Button>
          </div>
        }
      >
        <h3 className="text-footnote font-semibold uppercase tracking-[0.08em] text-ink-muted">{t("deleteWhatTitle")}</h3>
        <ul className="mt-2 flex flex-col gap-1.5 text-subhead text-ink">
          {(["d1", "d2", "d3", "d4", "d5"] as const).map((k) => (
            <li key={k} className="flex gap-2">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ink-subtle" /> {t(`deleteWhat.${k}`)}
            </li>
          ))}
        </ul>
        <h3 className="mt-5 text-footnote font-semibold uppercase tracking-[0.08em] text-ink-muted">{t("deleteKeptTitle")}</h3>
        <p className="mt-2 text-subhead text-ink-muted">{t("deleteKept")}</p>
      </Sheet>
    </div>
  );
}

function KV({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="mt-4">
      <p className="text-footnote font-semibold uppercase tracking-[0.08em] text-ink-muted">{title}</p>
      <dl className="mt-2 divide-y divide-border/60 overflow-hidden rounded-lg bg-surface-sunken">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 px-4 py-2.5">
            <dt className="text-subhead text-ink">{k}</dt>
            <dd className="tabular font-mono text-footnote text-ink-muted">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
