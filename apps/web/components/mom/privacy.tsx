"use client";

import type { ConsentScopes } from "@mindmom/shared";
import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { ChevronDown, Code2, MicOff, NotebookPen, ShieldCheck, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import * as React from "react";
import { DisplayTitle, GlassCard, GlassPanel, MonoLabel } from "@/components/cinematic/glass";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { toast } from "@/components/ui/toaster";
import { ConsentList, SCOPE_ORDER } from "./consent-list";
import { useMom } from "./mom-context";
import { DawnBackdrop } from "./dawn-backdrop";
import { PrivacySettings } from "./privacy-settings";
import { applyAccessibility } from "./settings-store";
import { KEYS, read, wipeDevice, type LastUpload } from "./store";
import { getConsent, updateConsent, type ConsentRecord } from "@/lib/services/consent";
import { deleteMyData } from "@/lib/services/mother";
import { ServiceError } from "@/lib/services/http";

const Sheet = dynamic(() => import("@/components/ios/sheet").then((module) => module.Sheet));
const WearableConnect = dynamic(() => import("./wearable-connect").then((module) => module.WearableConnect));

const fmtNum = (v: unknown) => (typeof v === "number" ? (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(Math.abs(v) < 1 ? 3 : 2)) : v == null ? "—" : String(v));

export function Privacy() {
  const t = useTranslations("privacy");
  const tf = useTranslations("privacy.fields");
  const tsc = useTranslations("consent.scopes");
  const more = useTranslations("mom.more");
  const router = useRouter();
  const reduce = useReducedMotion();
  const { mother, motherId, refresh } = useMom();
  const ts = useTranslations("privacy.preferences");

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
      setHistory((await getConsent(motherId)).history);
    } catch {
      /* offline */
    }
  }, [motherId]);
  React.useEffect(() => void loadHistory(), [loadHistory]);

  async function update(key: keyof ConsentScopes, value: boolean) {
    if (!consent || !motherId || saving) return;
    const prev = consent;
    const next = { ...consent, [key]: value };
    setConsent(next);
    setSaving(true);
    try {
      await updateConsent(motherId, next);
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
      await deleteMyData(motherId).catch((error: unknown) => {
        if (!(error instanceof ServiceError) || error.status !== 404) throw error;
      });
      await fetch("/api/auth/demo", { method: "DELETE" }).catch(() => null);
      await wipeDevice(motherId);
      applyAccessibility({ largerText: false, reduceMotion: false });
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
    <main className="relative px-4 py-5 sm:px-0">
      <DawnBackdrop />
      <div className="relative space-y-3">
        <GlassPanel className="!p-4 sm:!p-6">
          <DisplayTitle size="lg" lead={more("privacy")} />
          <p className="mt-2 text-sm text-ink-muted">{t("subtitle")}</p>
        </GlassPanel>
        <PrivacySettings />

      {/* What left my phone */}
      <GlassCard as="section" id="left" aria-labelledby="left-h" className="scroll-mt-24 !p-4 sm:!p-6" data-testid="left-panel">
        <div>
          <h2 id="left-h" className="font-display text-title-1 text-ink">
            {t("leftTitle")}
          </h2>
          <p className="mt-1 text-subhead text-ink-muted">{t("leftBody")}</p>
          <div className="mt-4 flex items-center gap-3 rounded-lg bg-surface-sunken px-4 py-3">
            <MicOff aria-hidden className="size-5 text-ink-muted" />
            <span className="flex-1 text-callout font-medium text-ink">{t("rawAudio")}</span>
            <span className="rounded-pill px-2.5 py-1 text-caption font-medium text-ink ring-1 ring-border-strong">{t("never")}</span>
          </div>
        </div>

        <div className="mt-3">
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
      </GlassCard>

      {/* Choices */}
      <GlassCard as="section" className="!p-4 sm:!p-6">
        <MonoLabel as="h2">{ts("dataSharing")}</MonoLabel>
        <p className="mt-1 text-subhead text-ink-muted">{t("choicesBody")}</p>
        <div className={cn("mt-4", saving && "opacity-80")}>
          {consent ? <ConsentList value={consent} onChange={(k, v) => void update(k, v)} disabled={saving} /> : <div className="h-64 motion-safe:animate-pulse rounded-lg bg-surface-sunken" />}
        </div>
      </GlassCard>

      {/* history */}
      <GlassCard as="section" className="!p-4 sm:!p-6">
        <MonoLabel as="h2" className="mb-2 block">{ts("consent")}</MonoLabel>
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
                    <span className={cn("rounded-pill px-2.5 py-0.5 text-caption font-semibold", h.revokedAt ? "bg-surface-sunken text-ink-muted" : "text-ink ring-1 ring-border-strong")}>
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
      </GlassCard>

      {/* wearable */}
      <GlassCard className="!p-0">
        <WearableConnect consented={!!consent?.wearable} onEnableConsent={() => void update("wearable", true)} />
      </GlassCard>

      {/* delete */}
      <GlassCard as="section" className="!p-4 sm:!p-6">
        <h2 className="text-headline font-semibold text-ink">{t("deleteTitle")}</h2>
        <p className="mt-1 text-subhead text-ink-muted">{t("deleteIntro")}</p>
        <Button variant="outline" size="lg" block className="mt-4" leadingIcon={<Trash2 />} onClick={() => setDelOpen(true)} data-testid="delete-open">
          {t("delete")}
        </Button>
      </GlassCard>
      <p className="mm-glass flex items-start gap-2 rounded-xl p-3 text-caption text-ink-muted">
        <ShieldCheck aria-hidden className="mt-0.5 size-3.5 shrink-0" /> {t("footer")}
      </p>

      {delOpen && <Sheet
        open={delOpen}
        onOpenChange={(v) => !deleting && setDelOpen(v)}
        title={t("deleteSheetTitle")}
        description={t("deleteSheetBody")}
        footer={
          <div className="flex flex-col gap-2 pb-2">
            <Button variant="primary" size="lg" block loading={deleting} onClick={() => void erase()} data-testid="delete-confirm">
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
      </Sheet>}
      </div>
    </main>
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
