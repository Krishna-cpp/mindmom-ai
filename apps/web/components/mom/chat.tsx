"use client";

import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { ArrowUp, ChevronLeft, Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { assessTextSync } from "@/lib/safety";
import { cn } from "@/components/ui/cn";
import { useMom } from "./mom-context";
import { HelpPill } from "./shell";

interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: number;
}

const SESSION_KEY = "mm_chat_session";

/**
 * Saathi — the companion chat. Every message is checked ON DEVICE (assessTextSync) before it is sent;
 * crisis language routes to /crisis at once (and the message still goes to the server, which escalates).
 */
export function Chat() {
  const t = useTranslations("chat");
  const ts = useTranslations("mom.shell");
  const locale = useLocale() as "en" | "hi" | "kn";
  const router = useRouter();
  const reduce = useReducedMotion();
  const { mother, motherId, online } = useMom();
  const [msgs, setMsgs] = React.useState<Msg[]>([]);
  const [draft, setDraft] = React.useState("");
  const [typing, setTyping] = React.useState(false);
  const [note, setNote] = React.useState<string | null>(null);
  const endRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    let restored: Msg[] | null = null;
    try {
      restored = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "null");
    } catch {
      restored = null;
    }
    setMsgs(
      restored?.length
        ? restored
        : [{ id: "hello", role: "assistant", content: t("greeting", { name: mother?.name ?? "" }), at: Date.now() }],
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    try {
      if (msgs.length) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(msgs.slice(-40)));
    } catch {
      /* ignore */
    }
    endRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [msgs, typing, reduce]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || !motherId || typing) return;
    setNote(null);
    const mine: Msg = { id: `${Date.now()}`, role: "user", content, at: Date.now() };
    const next = [...msgs, mine];
    setMsgs(next);
    setDraft("");
    const payload = { motherId, locale, messages: next.slice(-20).map(({ role, content: c }) => ({ role, content: c })) };

    // 1) On-device safety first (works offline).
    if (assessTextSync(content).crisis) {
      void fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), keepalive: true }).catch(() => null);
      router.push(`/crisis?m=${encodeURIComponent(motherId)}`);
      return;
    }
    if (!online) {
      setNote(t("offline"));
      return;
    }
    setTyping(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      if (res.status === 429) {
        setNote(t("slowDown"));
        return;
      }
      if (!res.ok) throw new Error();
      const j = (await res.json()) as { crisis: boolean; reply: string | null };
      if (j.crisis) {
        router.push(`/crisis?m=${encodeURIComponent(motherId)}`);
        return;
      }
      // a short, human pause so the typing indicator is felt, not flashed
      await new Promise((r) => setTimeout(r, reduce ? 0 : 500));
      if (j.reply) setMsgs((m) => [...m, { id: `${Date.now()}-a`, role: "assistant", content: j.reply!, at: Date.now() }]);
    } catch {
      setNote(t("error"));
    } finally {
      setTyping(false);
    }
  }

  const suggestions = [t("s1"), t("s2"), t("s3")];
  const onlyGreeting = msgs.length <= 1;

  return (
    <div className="flex min-h-dvh flex-col">
      {/* header */}
      <div className="sticky top-0 z-30 border-b border-border bg-bg pt-safe">
        <div className="flex h-[60px] items-center gap-3 px-3">
          <Link href="/mom" aria-label={ts("home")} className="grid size-11 shrink-0 place-items-center rounded-pill text-ink hover:bg-ink/5">
            <ChevronLeft aria-hidden className="size-6" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-headline font-semibold leading-tight text-ink">{t("title")}</p>
            <p className="truncate text-caption text-ink-muted">{typing ? t("typing") : t("subtitle")}</p>
          </div>
          <HelpPill compact />
        </div>
      </div>

      <div className="flex justify-center px-4 pt-3">
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-sunken px-3 py-1.5 text-caption font-medium text-ink-muted" data-testid="chat-disclaimer">
          <Info aria-hidden className="size-3.5" /> {t("disclaimer")}
        </span>
      </div>

      {/* thread */}
      <div className="flex flex-1 flex-col gap-2 px-4 pb-44 pt-4" role="log" aria-live="polite" aria-label={t("title")}>
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <motion.div
              key={m.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[82%] whitespace-pre-wrap px-4 py-2.5 text-callout leading-relaxed",
                  m.role === "user"
                    ? "rounded-[22px] rounded-br-[8px] bg-accent text-accent-ink"
                    : "rounded-[22px] rounded-bl-[8px] bg-surface-raised text-ink ring-1 ring-border/50",
                )}
              >
                {m.content}
                <span className={cn("ml-2 inline-block translate-y-0.5 text-[11px] tabular", m.role === "user" ? "text-accent-ink/70" : "text-ink-subtle")}>
                  {new Date(m.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
              </div>
            </motion.div>
          ))}
          {typing && (
            <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex justify-start" aria-label={t("typing")}>
              <div className="flex items-center gap-1 rounded-[22px] rounded-bl-[8px] bg-surface-raised px-4 py-3.5 ring-1 ring-border/50">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="size-2 rounded-full bg-ink-subtle motion-safe:animate-bounce"
                    style={{ animationDelay: `${i * 140}ms`, animationDuration: "1s" }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {note && <p className="mx-auto mt-2 text-center text-callout text-ink-muted">{note}</p>}
        <div ref={endRef} />
      </div>

      {/* composer: sits just above the tab bar */}
      <div className="fixed inset-x-0 bottom-[calc(68px+max(env(safe-area-inset-bottom),12px))] z-30 mx-auto max-w-[560px] px-3 pb-2">
        {onlyGreeting && (
          <div className="scrollbar-none -mx-3 mb-2 flex gap-2 overflow-x-auto px-3">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void send(s)}
                className="h-9 shrink-0 rounded-pill bg-surface-raised px-4 text-footnote font-medium text-ink ring-1 ring-border transition-opacity duration-150 active:opacity-70"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
          className="flex items-end gap-2 rounded-[26px] bg-surface-raised p-1.5 pl-4 ring-1 ring-border"
        >
          <label htmlFor="chat-input" className="sr-only">
            {t("placeholder")}
          </label>
          <textarea
            id="chat-input"
            ref={inputRef}
            data-testid="chat-input"
            rows={1}
            value={draft}
            maxLength={2000}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(draft);
              }
            }}
            placeholder={t("placeholder")}
            className="max-h-32 min-h-10 flex-1 resize-none bg-transparent py-2 text-callout text-ink outline-none placeholder:text-ink-subtle [field-sizing:content]"
          />
          <button
            type="submit"
            aria-label={t("send")}
            disabled={!draft.trim() || typing}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition-opacity duration-150 active:opacity-70 disabled:opacity-35"
          >
            <ArrowUp className="size-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
