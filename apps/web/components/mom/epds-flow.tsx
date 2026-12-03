"use client";

import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { Check, Clock, Languages, MessageCircleHeart, Phone } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { EPDS_FORMS } from "@/content/epds";
import { sendOrQueue } from "@/lib/offline/queue";
import { HELPLINES } from "@/components/crisis/crisis-support";
import { Orb } from "@/components/orb/orb";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { FlowHeader } from "./flow-header";
import { useMom } from "./mom-context";
import { KEYS, write } from "./store";

type Stage = "intro" | number | "review" | "saving" | "done";

/**
 * Weekly EPDS (Cox, Holden & Sagovsky 1987). One item per screen, back allowed.
 * She never sees a total. Item 10 > 0 → /crisis right after submit (decided ON DEVICE,
 * so it works offline; the server escalates too).
 */
export function EpdsFlow() {
  const t = useTranslations("epds");
  const locale = useLocale() as "en" | "hi" | "kn";
  const form = EPDS_FORMS[locale] ?? EPDS_FORMS.en;
  const router = useRouter();
  const reduce = useReducedMotion();
  const { motherId, refresh } = useMom();

  const [stage, setStage] = React.useState<Stage>("intro");
  const [answers, setAnswers] = React.useState<(number | null)[]>(() => Array(10).fill(null));
  const [dir, setDir] = React.useState(1);
  const [queued, setQueued] = React.useState(false);
  const advanceRef = React.useRef<number | null>(null);

  React.useEffect(() => () => {
    if (advanceRef.current) window.clearTimeout(advanceRef.current);
  }, []);

  const go = (s: Stage, d = 1) => {
    setDir(d);
    setStage(s);
  };

  function choose(i: number, score: number) {
    setAnswers((a) => {
      const n = [...a];
      n[i] = score;
      return n;
    });
    if (advanceRef.current) window.clearTimeout(advanceRef.current);
    advanceRef.current = window.setTimeout(() => go(i < 9 ? i + 1 : "review"), reduce ? 60 : 320);
  }

  async function submit() {
    if (!motherId || answers.some((a) => a === null)) return;
    const items = answers as number[];
    setStage("saving");
    const r = await sendOrQueue("/api/epds", { motherId, at: new Date().toISOString(), items, locale }, "Weekly reflection");
    write(KEYS.lastEpds, new Date().toISOString());
    const resp = r.response as { crisis?: boolean } | undefined;
    // On-device hard trigger: item 10 > 0 always routes to support, online or not.
    if ((items[9] ?? 0) > 0 || resp?.crisis) {
      router.push(`/crisis?m=${encodeURIComponent(motherId)}`);
      return;
    }
    setQueued(r.queued);
    go("done");
    void refresh();
  }

  const idx = typeof stage === "number" ? stage : stage === "review" || stage === "saving" || stage === "done" ? 10 : -1;
  const variants = reduce
    ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        enter: (d: number) => ({ opacity: 0, x: d * 36 }),
        center: { opacity: 1, x: 0 },
        exit: (d: number) => ({ opacity: 0, x: d * -36 }),
      };

  const dots =
    idx >= 0 && stage !== "done" ? (
      <div className="flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={10} aria-valuenow={Math.min(idx + 1, 10)} aria-label={t("progress", { current: Math.min(idx + 1, 10), total: 10 })}>
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-pill transition-all duration-500 ease-out",
              i === idx ? "w-5 bg-accent" : answers[i] !== null ? "w-1.5 bg-accent/60" : "w-1.5 bg-ink/15",
            )}
          />
        ))}
      </div>
    ) : null;

  const footnote = (
    <footer className="mt-8 border-t border-border/70 pt-4 text-caption text-ink-muted">
      <p>
        {t("source")}: {form.citation}
      </p>
      <p className="mt-0.5">{form.copyright}</p>
    </footer>
  );

  const badge = !form.validated && (
    <span className="inline-flex items-center gap-1.5 rounded-pill bg-honey-soft px-3 py-1.5 text-caption font-semibold text-honey-ink" data-testid="epds-unvalidated">
      <Languages aria-hidden className="size-3.5" />
      {t("unvalidated")}
    </span>
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <FlowHeader
        onBack={typeof stage === "number" ? () => go(stage === 0 ? "intro" : stage - 1, -1) : stage === "review" ? () => go(9, -1) : undefined}
        center={dots}
      />
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.main
          key={String(stage === "saving" ? "review" : stage)}
          custom={dir}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: reduce ? 0.1 : 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-1 flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          {stage === "intro" && (
            <>
              <div className="mx-auto mt-2 size-40">
                <Orb mood="calm" />
              </div>
              <p className="mt-4 text-footnote font-semibold uppercase tracking-[0.1em] text-accent">{t("eyebrow")}</p>
              <h1 className="mt-1 font-display text-large-title text-ink">{t("title")}</h1>
              <p className="mt-3 text-body text-ink-muted">{t("intro")}</p>
              <ul className="mt-5 flex flex-col gap-2 text-subhead text-ink">
                <li className="flex items-center gap-2.5"><Clock aria-hidden className="size-4 text-accent" /> {t("minutes")}</li>
                <li className="flex items-center gap-2.5"><Check aria-hidden className="size-4 text-accent" /> {t("pastWeek")}</li>
                <li className="flex items-center gap-2.5"><Check aria-hidden className="size-4 text-accent" /> {t("noScore")}</li>
              </ul>
              {badge && <div className="mt-5">{badge}</div>}
              <div className="mt-auto pt-8">
                <Button size="xl" block onClick={() => go(0)} data-testid="epds-start">
                  {t("start")}
                </Button>
              </div>
              {footnote}
            </>
          )}

          {typeof stage === "number" && (
            <>
              <p className="mt-6 text-subhead font-medium text-ink-muted">{form.stem}</p>
              <h1 className="mt-2 font-display text-[1.95rem] leading-[1.14] text-ink" data-testid="epds-question">
                {form.items[stage]!.text}
              </h1>
              {badge && <div className="mt-3">{badge}</div>}
              <div className="mt-7 flex flex-col gap-2.5" role="radiogroup" aria-label={form.items[stage]!.text}>
                {form.items[stage]!.options.map((o) => {
                  const sel = answers[stage] === o.score;
                  return (
                    <button
                      key={o.label}
                      type="button"
                      role="radio"
                      aria-checked={sel}
                      onClick={() => choose(stage, o.score)}
                      className={cn(
                        "flex min-h-[60px] w-full items-center gap-3 rounded-lg px-5 py-3.5 text-left ring-1 transition-[background-color,box-shadow,transform] duration-200 active:scale-[0.985]",
                        sel ? "bg-ink text-ink-inverse ring-ink" : "bg-surface-raised text-ink ring-border/70 hover:ring-border-strong",
                      )}
                    >
                      <span className="flex-1 text-callout font-medium">{o.label}</span>
                      <span className={cn("grid size-6 shrink-0 place-items-center rounded-full ring-1", sel ? "bg-white/15 ring-white/40" : "ring-border-strong")}>
                        {sel && <Check className="size-4" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-auto pt-8 text-center text-footnote text-ink-muted">{t("progress", { current: stage + 1, total: 10 })}</p>
              {footnote}
            </>
          )}

          {(stage === "review" || stage === "saving") && (
            <>
              <div className="mx-auto mt-4 size-36">
                <Orb mood={stage === "saving" ? "loading" : "calm"} />
              </div>
              <h1 className="mt-4 text-center font-display text-large-title text-ink">{t("reviewTitle")}</h1>
              <p className="mx-auto mt-2 max-w-sm text-center text-body text-ink-muted">{t("reviewBody")}</p>
              <div className="mt-auto flex flex-col gap-2 pt-8">
                <Button size="xl" block loading={stage === "saving"} onClick={() => void submit()} data-testid="epds-submit">
                  {t("submit")}
                </Button>
                <Button size="lg" variant="ghost" block onClick={() => go(0, -1)} disabled={stage === "saving"}>
                  {t("reviewAnswers")}
                </Button>
              </div>
            </>
          )}

          {stage === "done" && (
            <>
              <div className="mx-auto mt-4 size-[min(64vw,260px)]">
                <Orb mood="success" />
              </div>
              <h1 className="mt-4 text-center font-display text-[2.3rem] leading-[1.06] text-ink" data-testid="epds-done">
                {t("doneTitle")}
              </h1>
              <p className="mx-auto mt-3 max-w-sm text-center text-body text-ink-muted">{t("doneBody")}</p>
              {queued && <p className="mx-auto mt-4 rounded-pill bg-honey-soft px-4 py-2 text-footnote text-honey-ink">{t("queued")}</p>}
              <h2 className="mt-8 text-footnote font-semibold uppercase tracking-[0.08em] text-ink-muted">{t("resourcesTitle")}</h2>
              <ul className="mt-3 flex flex-col divide-y divide-border/70 overflow-hidden rounded-xl bg-surface-raised ring-1 ring-border/60">
                <li>
                  <a href={`tel:${HELPLINES.teleManas.tel}`} className="flex min-h-14 items-center gap-3 px-4 py-3 active:bg-ink/5">
                    <span className="grid size-8 place-items-center rounded-[9px] bg-lilac-soft text-lilac-ink"><Phone className="size-[18px]" /></span>
                    <span className="flex-1">
                      <span className="block text-callout text-ink">{t("teleManas")}</span>
                      <span className="block text-footnote text-ink-muted">{t("teleManasDesc")}</span>
                    </span>
                    <span className="text-subhead font-semibold text-accent tabular">{HELPLINES.teleManas.display}</span>
                  </a>
                </li>
                <li>
                  <Link href="/mom/chat" className="flex min-h-14 items-center gap-3 px-4 py-3 active:bg-ink/5">
                    <span className="grid size-8 place-items-center rounded-[9px] bg-sage-soft text-sage-ink"><MessageCircleHeart className="size-[18px]" /></span>
                    <span className="flex-1 text-callout text-ink">{t("saathi")}</span>
                  </Link>
                </li>
              </ul>
              <div className="mt-auto pt-8">
                <Button asChild size="xl" block>
                  <Link href="/mom">{t("backHome")}</Link>
                </Button>
              </div>
            </>
          )}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}
