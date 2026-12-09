"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { DisplayTitle, GlassCard, GlassPanel, MonoLabel } from "@/components/cinematic/glass";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { assessTextSync } from "@/lib/safety";
import { MOOD_STATES } from "@/lib/services/checkins";
import { list, remove, save, type JournalEntry } from "@/lib/services/journal";
import { DawnBackdrop } from "./dawn-backdrop";

export function Journal({ motherId }: { motherId: string }) {
  const t = useTranslations("mom.journal");
  const moodLabel = useTranslations("mom.mood.states");
  const format = useFormatter();
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [editor, setEditor] = useState<{ id?: string; text: string; mood: string } | null>(null);
  const [revision, setRevision] = useState(0);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const editing = editor ? editor.id ?? "new" : null;
  const crisisHref = `/crisis?from=button&m=${encodeURIComponent(motherId)}`;

  useEffect(() => {
    let active = true;
    void list(query.trim(), filter || undefined, motherId).then((result) => {
      if (active) setEntries(result);
    });
    return () => { active = false; };
  }, [query, filter, motherId, revision]);

  useEffect(() => {
    if (editing) editorRef.current?.focus();
  }, [editing]);

  async function submit() {
    const text = editor?.text.trim();
    if (!editor || !text || busy) return;
    const crisis = assessTextSync(text).crisis;
    setBusy(true);
    setError(false);
    try {
      await save({ id: editor.id, text, mood: editor.mood || undefined }, motherId);
      setEditor(null);
      setRevision((current) => current + 1);
    } catch {
      setError(true);
    } finally {
      if (crisis) window.location.href = crisisHref;
      setBusy(false);
    }
  }

  async function erase(id: string) {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await remove(id, motherId);
      if (editor?.id === id) setEditor(null);
      setConfirm(null);
      setRevision((current) => current + 1);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const moodOptions = MOOD_STATES.map(({ key }) => <option key={key} value={key}>{moodLabel(key)}</option>);
  const field = "mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-ink";
  return (
    <main className="relative px-4 py-5 sm:px-0">
      <DawnBackdrop />
      <div className="relative space-y-3">
        <GlassPanel className="!p-4 sm:!p-6">
          <DisplayTitle size="lg" lead={t("title")} />
          <p className="mt-3 rounded-xl bg-accent-soft p-3 text-sm font-medium text-accent-soft-ink">{t("privacy")}</p>
          {!editor ? (
            <Button block className="mt-4" onClick={() => { setError(false); setEditor({ text: "", mood: "" }); }}>{t("new")}</Button>
          ) : (
            <form className="mt-4 space-y-3" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
              <label className="block text-sm font-medium">
                {t("entry")}
                <Textarea ref={editorRef} value={editor.text} readOnly={busy} onChange={(event) => setEditor({ ...editor, text: event.target.value })} rows={5} maxLength={4000} className="mt-1" />
              </label>
              <label className="block text-sm font-medium">
                {t("tag")}
                <select disabled={busy} value={editor.mood} onChange={(event) => setEditor({ ...editor, mood: event.target.value })} className={field}>
                  <option value="">{t("noTag")}</option>
                  {moodOptions}
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                <Button className="flex-1" type="submit" loading={busy} disabled={!editor.text.trim()}>{t("save")}</Button>
                <Button variant="outline" disabled={busy} onClick={() => setEditor(null)}>{t("cancel")}</Button>
              </div>
            </form>
          )}
          {error && <p role="alert" className="mt-3 text-sm text-ink">{t("storageError")}</p>}
        </GlassPanel>
        <GlassCard as="section" className="!p-4 sm:!p-6">
          <MonoLabel as="h2">{t("entries")}</MonoLabel>
          <label className="mt-3 block text-sm font-medium">
            {t("search")}
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} className={field} />
          </label>
          <label className="mt-3 block text-sm font-medium">
            {t("filter")}
            <select value={filter} onChange={(event) => setFilter(event.target.value)} className={field}>
              <option value="">{t("allTags")}</option>
              {moodOptions}
            </select>
          </label>
          {entries?.length === 0 && <p className="mt-4 text-sm text-ink-muted">{t(query.trim() || filter ? "noMatches" : "empty")}</p>}
          <ul className="mt-3 divide-y divide-border">
            {entries?.map(({ at, id, mood, text }) => (
              <li key={id} className="space-y-2 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <time dateTime={at} className="text-sm text-ink-muted">{format.dateTime(new Date(at), { dateStyle: "medium" })}</time>
                  {mood && moodLabel.has(mood) && <MonoLabel>{moodLabel(mood)}</MonoLabel>}
                </div>
                <p className="whitespace-pre-wrap break-words text-sm">{text}</p>
                {confirm === id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="w-full text-sm">{t("confirm")}</p>
                    <Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>{t("cancel")}</Button>
                    <Button loading={busy} onClick={() => void erase(id)}>{t("delete")}</Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={busy} variant="outline" onClick={() => {
                      setError(false);
                      setEditor({ id, mood: mood ?? "", text });
                    }}>{t("edit")}</Button>
                    <Button disabled={busy} variant="ghost" onClick={() => setConfirm(id)}>{t("delete")}</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </main>
  );
}
