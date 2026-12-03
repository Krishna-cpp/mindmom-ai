"use client";

import type { ConsentScopes } from "@mindmom/shared";
import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { Check, ChevronLeft, Ear, BookOpen, BookOpenText, Sparkles, X as XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { setLocale } from "@/i18n/actions";
import { localeLabels, locales, type Locale } from "@/i18n/config";
import { Sheet } from "@/components/ios/sheet";
import { Orb } from "@/components/orb/orb";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Field, Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { ConsentList } from "./consent-list";
import { useMom } from "./mom-context";
import { HelpPill } from "./shell";
import { DEFAULT_CONSENT, KEYS, write } from "./store";

type AgeBand = "<20" | "20-24" | "25-29" | "30-34" | "35+";
type Literacy = "low" | "medium" | "high";
const AGE_BANDS: AgeBand[] = ["<20", "20-24", "25-29", "30-34", "35+"];
const AGE_KEY: Record<AgeBand, string> = { "<20": "lt20", "20-24": "a20", "25-29": "a25", "30-34": "a30", "35+": "a35" };

const STEPS = ["language", "welcome", "about", "profile", "you", "consent", "ready"] as const;
type Step = (typeof STEPS)[number];

export function Onboarding() {
  const t = useTranslations("mom.onboarding");
  const tc = useTranslations("common.actions");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const reduce = useReducedMotion();
  const { adopt, setDiscreet } = useMom();

  const [step, setStep] = React.useState<Step>("language");
  const [dir, setDir] = React.useState(1);
  const [name, setName] = React.useState("");
  const [baby, setBaby] = React.useState("");
  const [age, setAge] = React.useState<AgeBand | null>(null);
  const [region, setRegion] = React.useState<"rural" | "urban">("urban");
  const [literacy, setLiteracy] = React.useState<Literacy | null>(null);
  const [consent, setConsent] = React.useState<ConsentScopes>(DEFAULT_CONSENT);
  const [contact, setContact] = React.useState("");
  const [discreet, setDiscreetLocal] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [demoOpen, setDemoOpen] = React.useState(false);
  const [createdId, setCreatedId] = React.useState<string | null>(null);

  const idx = STEPS.indexOf(step);
  const go = (s: Step) => {
    setDir(STEPS.indexOf(s) > idx ? 1 : -1);
    setStep(s);
    window.scrollTo({ top: 0 });
  };
  const back = () => idx > 0 && go(STEPS[idx - 1]!);

  const today = new Date().toISOString().slice(0, 10);
  const babyValid = !!baby && baby <= today && new Date(baby).getTime() > Date.now() - 400 * 86_400_000;

  async function create() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/mothers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          displayName: name.trim(),
          locale,
          ageBand: age,
          region,
          literacyProxy: literacy,
          deliveryDate: new Date(`${baby}T00:00:00`).toISOString(),
          trustedContact: consent.trustedContact && contact.trim() ? contact.trim() : undefined,
          discreetMode: discreet,
          consent,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { motherId } = (await res.json()) as { motherId: string };
      write(KEYS.literacy, literacy);
      setDiscreet(discreet);
      // Adopt only when she leaves the "ready" screen (adopting re-renders /mom as Today).
      setCreatedId(motherId);
      go("ready");
    } catch {
      setErr(t("errorCreate"));
    } finally {
      setBusy(false);
    }
  }

  const variants = reduce
    ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        enter: (d: number) => ({ opacity: 0, x: d * 40 }),
        center: { opacity: 1, x: 0 },
        exit: (d: number) => ({ opacity: 0, x: d * -40 }),
      };

  const progressSteps = STEPS.length - 2; // language & ready aren't counted
  const showChrome = step !== "language" && step !== "ready";

  return (
    <div className="flex min-h-dvh flex-col">
      {/* top bar */}
      <div className="sticky top-0 z-30 bg-bg/80 pt-safe backdrop-blur-xl">
        <div className="flex h-[52px] items-center justify-between px-2">
          <div className="min-w-11">
            {showChrome && (
              <button
                type="button"
                onClick={back}
                aria-label={tc("back")}
                className="grid size-11 place-items-center rounded-pill text-ink transition active:scale-95 hover:bg-ink/5"
              >
                <ChevronLeft className="size-6" />
              </button>
            )}
          </div>
          {showChrome && (
            <div className="flex flex-1 justify-center gap-1.5" aria-label={t("step", { n: idx, total: progressSteps })} role="progressbar" aria-valuemin={1} aria-valuemax={progressSteps} aria-valuenow={idx}>
              {Array.from({ length: progressSteps }, (_, i) => (
                <span key={i} className={cn("h-1 w-7 rounded-pill transition-colors duration-500", i < idx ? "bg-accent" : "bg-ink/10")} />
              ))}
            </div>
          )}
          <div className="flex min-w-11 justify-end pr-2">
            <HelpPill compact />
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.main
          key={step}
          custom={dir}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: reduce ? 0.12 : 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-1 flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          {step === "language" && <LanguageStep onNext={() => go("welcome")} onDemo={() => setDemoOpen(true)} />}

          {step === "welcome" && (
            <StepLayout
              footer={
                <Button size="xl" block onClick={() => go("about")} data-testid="ob-begin">
                  {t("begin")}
                </Button>
              }
            >
              <div className="mx-auto mt-2 size-[min(72vw,300px)]">
                <Orb mood="calm" label={t("orbLabel")} />
              </div>
              <h1 className="mt-6 font-display text-[2.6rem] leading-[1.04] tracking-[-0.02em] text-ink">
                {t.rich("welcomeTitle", { em: (c) => <em className="text-accent">{c}</em> })}
              </h1>
              <p className="mt-4 text-body text-ink-muted">{t("welcomeBody")}</p>
            </StepLayout>
          )}

          {step === "about" && (
            <StepLayout
              footer={
                <Button size="xl" block onClick={() => go("profile")} data-testid="ob-about-next">
                  {t("understand")}
                </Button>
              }
            >
              <Eyebrow>{t("aboutEyebrow")}</Eyebrow>
              <h1 className="font-display text-large-title text-ink">{t("aboutTitle")}</h1>
              <ul className="mt-6 flex flex-col gap-3">
                {(["is1", "is2", "is3"] as const).map((k) => (
                  <li key={k} className="flex gap-3 rounded-lg bg-sage-soft/70 p-4 text-sage-ink">
                    <Check aria-hidden className="mt-0.5 size-5 shrink-0" />
                    <span className="text-callout">{t(k)}</span>
                  </li>
                ))}
              </ul>
              <h2 className="mt-8 text-footnote font-semibold uppercase tracking-[0.08em] text-ink-muted">{t("notTitle")}</h2>
              <ul className="mt-3 flex flex-col divide-y divide-border/70 rounded-lg bg-surface-raised ring-1 ring-border/60">
                {(["not1", "not2", "not3"] as const).map((k) => (
                  <li key={k} className="flex gap-3 p-4">
                    <XIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-subtle" />
                    <span className="text-callout text-ink">{t(k)}</span>
                  </li>
                ))}
              </ul>
            </StepLayout>
          )}

          {step === "profile" && (
            <StepLayout
              footer={
                <Button size="xl" block disabled={!name.trim() || !babyValid} onClick={() => go("you")} data-testid="ob-profile-next">
                  {tc("continue")}
                </Button>
              }
            >
              <Eyebrow>{t("profileEyebrow")}</Eyebrow>
              <h1 className="font-display text-large-title text-ink">{t("nameTitle")}</h1>
              <div className="mt-6 flex flex-col gap-6">
                <Field label={t("nameLabel")} htmlFor="ob-name" hint={t("nameHint")}>
                  <Input id="ob-name" autoComplete="given-name" placeholder={t("namePlaceholder")} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label={t("babyTitle")} htmlFor="ob-baby" hint={t("babyBody")} error={baby && !babyValid ? t("babyInvalid") : undefined}>
                  <Input id="ob-baby" type="date" max={today} value={baby} onChange={(e) => setBaby(e.target.value)} />
                </Field>
              </div>
            </StepLayout>
          )}

          {step === "you" && (
            <StepLayout
              footer={
                <Button size="xl" block disabled={!age || !literacy} onClick={() => go("consent")} data-testid="ob-you-next">
                  {tc("continue")}
                </Button>
              }
            >
              <Eyebrow>{t("youEyebrow")}</Eyebrow>
              <h1 className="font-display text-large-title text-ink">{t("youTitle")}</h1>
              <p className="mt-2 text-subhead text-ink-muted">{t("youBody")}</p>

              <Label>{t("ageLabel")}</Label>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("ageLabel")}>
                {AGE_BANDS.map((b) => (
                  <ChoiceChip key={b} selected={age === b} onClick={() => setAge(b)}>
                    {t(`age.${AGE_KEY[b]}`)}
                  </ChoiceChip>
                ))}
              </div>

              <Label>{t("areaLabel")}</Label>
              <SegmentedControl
                block
                size="lg"
                aria-label={t("areaLabel")}
                value={region}
                onValueChange={setRegion}
                options={[
                  { value: "rural", label: t("rural") },
                  { value: "urban", label: t("urban") },
                ]}
              />

              <Label>{t("readingLabel")}</Label>
              <div className="flex flex-col gap-2" role="radiogroup" aria-label={t("readingLabel")}>
                {(
                  [
                    ["low", <Ear key="i" />, t("readingLow"), t("readingLowHint")],
                    ["medium", <BookOpen key="i" />, t("readingMedium"), t("readingMediumHint")],
                    ["high", <BookOpenText key="i" />, t("readingHigh"), t("readingHighHint")],
                  ] as const
                ).map(([v, icon, label, hint]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={literacy === v}
                    onClick={() => setLiteracy(v)}
                    className={cn(
                      "flex min-h-16 items-center gap-3 rounded-lg px-4 py-3 text-left ring-1 transition-[background-color,box-shadow,transform] duration-200 active:scale-[0.985]",
                      literacy === v ? "bg-accent-soft text-accent-soft-ink ring-accent/40" : "bg-surface-raised ring-border/70",
                    )}
                  >
                    <span className="grid size-10 place-items-center rounded-md bg-white/60 [&_svg]:size-5">{icon}</span>
                    <span className="flex-1">
                      <span className="block text-callout font-medium">{label}</span>
                      <span className={cn("block text-footnote", literacy === v ? "opacity-80" : "text-ink-muted")}>{hint}</span>
                    </span>
                    <span className={cn("grid size-6 place-items-center rounded-full ring-1", literacy === v ? "bg-accent text-accent-ink ring-accent" : "ring-border-strong")}>
                      {literacy === v && <Check className="size-4" />}
                    </span>
                  </button>
                ))}
              </div>
            </StepLayout>
          )}

          {step === "consent" && (
            <StepLayout
              footer={
                <div className="flex flex-col gap-2">
                  {err && <p role="alert" className="rounded-md bg-honey-soft px-4 py-3 text-footnote text-honey-ink">{err}</p>}
                  <Button size="xl" block loading={busy} onClick={create} data-testid="ob-create">
                    {t("saveChoices")}
                  </Button>
                </div>
              }
            >
              <Eyebrow>{t("consentEyebrow")}</Eyebrow>
              <h1 className="font-display text-large-title text-ink">{t("consentTitle")}</h1>
              <p className="mt-2 text-subhead text-ink-muted">{t("consentBody")}</p>
              <div className="mt-6">
                <ConsentList
                  value={consent}
                  onChange={(k, v) => setConsent((c) => ({ ...c, [k]: v }))}
                  renderAfter={{
                    trustedContact: (
                      <div className="-mt-2 rounded-b-lg bg-surface-sunken px-4 pb-4 pt-5">
                        <Field label={t("trustedLabel")} htmlFor="ob-contact" hint={t("trustedHint")}>
                          <Input id="ob-contact" inputMode="tel" placeholder={t("trustedPlaceholder")} value={contact} maxLength={120} onChange={(e) => setContact(e.target.value)} />
                        </Field>
                      </div>
                    ),
                  }}
                />
              </div>
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-lilac-soft/60 p-4 text-footnote text-lilac-ink">
                <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0" />
                {t("revocable")}
              </p>
              <div className="mt-6 flex items-start gap-4 rounded-lg bg-surface-raised p-4 ring-1 ring-border/70">
                <div className="flex-1">
                  <p id="ob-discreet" className="text-headline font-semibold">{t("discreetTitle")}</p>
                  <p className="mt-0.5 text-subhead text-ink-muted">{t("discreetBody")}</p>
                </div>
                <Switch aria-labelledby="ob-discreet" checked={discreet} onCheckedChange={setDiscreetLocal} className="mt-1" />
              </div>
            </StepLayout>
          )}

          {step === "ready" && (
            <StepLayout
              footer={
                <div className="flex flex-col gap-2">
                  <Button size="xl" block onClick={async () => {
                      if (createdId) await adopt(createdId);
                      router.push("/mom/checkin");
                    }}
                    data-testid="ob-first-checkin">
                    {t("start")}
                  </Button>
                  <Button variant="ghost" size="lg" block onClick={() => createdId && void adopt(createdId)}>
                    {t("later")}
                  </Button>
                </div>
              }
            >
              <div className="mx-auto mt-4 size-[min(64vw,260px)]">
                <Orb mood="success" />
              </div>
              <h1 className="mt-6 text-center font-display text-[2.4rem] leading-[1.05] text-ink">{t("readyTitle", { name: name.trim() })}</h1>
              <p className="mx-auto mt-3 max-w-xs text-center text-body text-ink-muted">{t("readyBody")}</p>
            </StepLayout>
          )}
        </motion.main>
      </AnimatePresence>

      <DemoSheet open={demoOpen} onOpenChange={setDemoOpen} />
    </div>
  );
}

function StepLayout({ children, footer }: { children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <>
      <div className="flex-1 pt-4">{children}</div>
      <div className="sticky bottom-0 -mx-5 mt-8 bg-gradient-to-t from-bg via-bg/95 to-bg/0 px-5 pb-2 pt-6">{footer}</div>
    </>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-footnote font-semibold uppercase tracking-[0.1em] text-accent">{children}</p>;
}
function Label({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 mt-7 text-subhead font-medium text-ink">{children}</p>;
}

function ChoiceChip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "h-11 rounded-pill px-4 text-callout font-medium ring-1 ring-inset transition-[background-color,color,transform] duration-200 active:scale-[0.96]",
        selected ? "bg-ink text-ink-inverse ring-ink" : "bg-surface-raised text-ink ring-border",
      )}
    >
      {children}
    </button>
  );
}

/** Step 0 — language first, before any other words. */
function LanguageStep({ onNext, onDemo }: { onNext: () => void; onDemo: () => void }) {
  const t = useTranslations("mom.onboarding");
  const current = useLocale() as Locale;
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [chosen, setChosen] = React.useState<Locale>(current);
  React.useEffect(() => setChosen(current), [current]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 pt-6">
        <div className="mx-auto size-40">
          <Orb mood="calm" forceFallback />
        </div>
        <h1 className="mt-8 text-center font-display text-[2.1rem] leading-[1.1] text-ink">{t("languageTitle")}</h1>
        <p className="mt-2 text-center text-subhead text-ink-muted" lang="hi">
          आपको कौन-सी भाषा अपनी लगती है? · <span lang="kn">ನಿಮಗೆ ಯಾವ ಭಾಷೆ ಆಪ್ತವೆನಿಸುತ್ತದೆ?</span>
        </p>
        <ul className="mt-8 flex flex-col gap-2.5" role="radiogroup" aria-label={t("languageTitle")}>
          {locales.map((l) => {
            const sel = chosen === l;
            return (
              <li key={l}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  data-testid={`lang-${l}`}
                  onClick={() => {
                    setChosen(l);
                    start(async () => {
                      await setLocale(l);
                      router.refresh();
                    });
                  }}
                  className={cn(
                    "flex min-h-[68px] w-full items-center gap-4 rounded-lg px-5 text-left ring-1 transition-[background-color,box-shadow,transform] duration-200 active:scale-[0.985]",
                    sel ? "bg-surface-raised shadow-md ring-accent/50" : "bg-surface ring-border/70",
                  )}
                >
                  <span lang={l} className="flex-1 text-title-3 font-medium text-ink">
                    {localeLabels[l].native}
                  </span>
                  {l !== "en" && <span className="text-footnote text-ink-muted">{localeLabels[l].english}</span>}
                  <span className={cn("grid size-7 place-items-center rounded-full ring-1 transition", sel ? "bg-accent text-accent-ink ring-accent" : "ring-border-strong")}>
                    {sel && <Check className="size-4" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {chosen !== "en" && <p className="mt-4 text-center text-footnote text-ink-muted">{t("translationNote")}</p>}
      </div>
      <div className="sticky bottom-0 mt-8 flex flex-col gap-1 bg-gradient-to-t from-bg via-bg to-bg/0 pb-2 pt-6">
        <Button size="xl" block onClick={onNext} loading={pending} data-testid="lang-continue">
          {t("languageContinue")}
        </Button>
        <Button variant="ghost" size="md" block onClick={onDemo} className="text-ink-muted">
          {t("demo")}
        </Button>
      </div>
    </div>
  );
}

interface DemoPersona {
  id: string;
  name: string;
  locale: string;
  totalDays: number;
  motherId: string | null;
}

/** Demo only: sign in as a synthetic persona so judges can see a lived-in app. */
function DemoSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const t = useTranslations("mom.onboarding");
  const { adopt } = useMom();
  const [list, setList] = React.useState<DemoPersona[] | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const r = await fetch("/api/demo");
      if (!r.ok) throw new Error();
      const j = (await r.json()) as { personas: DemoPersona[] };
      setList(j.personas.map(({ id, name, locale, totalDays, motherId }) => ({ id, name, locale, totalDays, motherId })));
    } catch {
      setFailed(true);
    }
  }, []);

  React.useEffect(() => {
    if (open && !list) void load();
  }, [open, list, load]);

  async function pick(p: DemoPersona) {
    setBusy(p.id);
    try {
      let id = p.motherId;
      if (!id) {
        await fetch("/api/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "reset" }) });
        const r = await fetch("/api/demo");
        const j = (await r.json()) as { personas: DemoPersona[] };
        id = j.personas.find((x) => x.id === p.id)?.motherId ?? null;
      }
      if (!id) throw new Error();
      // We don't replay here: the demo control room owns the persona's timeline.
      await fetch("/api/auth/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role: "mother", motherId: id }) });
      await adopt(id);
      onOpenChange(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t("demoTitle")} description={t("demoBody")}>
      {failed && <p className="mb-3 rounded-md bg-honey-soft px-4 py-3 text-footnote text-honey-ink">{t("demoError")}</p>}
      {!list && !failed && <div className="h-40 animate-pulse rounded-lg bg-surface-sunken" />}
      <ul className="flex flex-col gap-2">
        {list?.map((p) => (
          <li key={p.id}>
            <Button variant="secondary" size="lg" block shape="rounded" loading={busy === p.id} disabled={!!busy} onClick={() => pick(p)} className="justify-between">
              <span>{p.name}</span>
              <span className="text-footnote text-ink-muted">{localeLabels[(p.locale as Locale) ?? "en"]?.native ?? p.locale}</span>
            </Button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
