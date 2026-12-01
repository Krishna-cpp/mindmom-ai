"use client";

import { BatteryFull, BatteryLow, BatteryMedium, ChevronLeft, ClipboardList, CloudOff, Delete, HeartHandshake, Lock, Moon, Phone, Plus, RefreshCw, Siren, Smile, Volume2, Wifi } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import helplinesRaw from "../../../../config/helplines.json";
import { EPDS_FORMS } from "@/content/epds";
import { LocaleSwitcher } from "@/components/i18n/locale-switcher";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { assessEpds, assessTextSync } from "@/lib/safety";
import { sendOrQueue } from "@/lib/offline/queue";
import { cache, checkPinOffline, rememberPin, relTime, toneFor, useOnline, useQueue, useSpeech, type AshaMother } from "./lib";

type Loc = "en" | "hi" | "kn";
type Screen =
  | { k: "signin" }
  | { k: "home" }
  | { k: "enrol" }
  | { k: "pin"; m: AshaMother }
  | { k: "mother"; m: AshaMother }
  | { k: "checkin"; m: AshaMother }
  | { k: "epds"; m: AshaMother }
  | { k: "saved"; m: AshaMother; queued: boolean }
  | { k: "crisis"; m: AshaMother; queued: boolean }
  | { k: "help"; m: AshaMother; state: "confirm" | "sent" | "queued" };

type Helplines = typeof helplinesRaw;

function useHelplines() {
  const [h, setH] = React.useState<Helplines>(() => cache.helplines<Helplines>() ?? helplinesRaw);
  React.useEffect(() => {
    fetch("/api/helplines")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.helplines) {
          setH(j);
          cache.setHelplines(j);
        }
      })
      .catch(() => {});
  }, []);
  const tm = h.helplines.find((x) => x.id === "tele-manas") ?? helplinesRaw.helplines[0]!;
  const em = h.helplines.find((x) => x.id === "erss-112") ?? helplinesRaw.helplines[1]!;
  return { tele: tm.numbers[0]!, emergency: em.numbers[0]! };
}

export function AshaApp() {
  const t = useTranslations("asha");
  const uiLocale = useLocale() as Loc;
  const online = useOnline();
  const { pending, sync } = useQueue();
  const [screen, setScreen] = React.useState<Screen>({ k: "signin" });
  const [mothers, setMothers] = React.useState<AshaMother[]>([]);
  const [fromCache, setFromCache] = React.useState(false);

  const loadMothers = React.useCallback(async () => {
    try {
      const r = await fetch("/api/asha/mothers", { cache: "no-store" });
      if (r.status === 403) return false;
      if (!r.ok) throw new Error();
      const j = (await r.json()) as { mothers: AshaMother[] };
      setMothers(j.mothers);
      cache.setMothers(j.mothers);
      setFromCache(false);
      return true;
    } catch {
      const c = cache.mothers();
      if (c) {
        setMothers(c);
        setFromCache(true);
        return true;
      }
      return false;
    }
  }, []);

  // resume an existing ASHA session (online or from the device cache)
  React.useEffect(() => {
    void (async () => {
      const ok = await loadMothers();
      if (ok && (cache.session() || !navigator.onLine)) setScreen({ k: "home" });
      else if (ok) {
        const s = await fetch("/api/auth/demo").then((r) => r.json()).catch(() => null);
        if (s?.session?.role === "asha") setScreen({ k: "home" });
      }
    })();
  }, [loadMothers]);

  // refresh list after a sync lands
  React.useEffect(() => {
    if (online && screen.k === "home") void loadMothers();
  }, [online, pending, screen.k, loadMothers]);

  const header = (
    <div className="sticky top-0 z-20 flex items-center justify-between gap-2 bg-bg/90 px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))] backdrop-blur">
      <span className={cn("flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-footnote font-semibold", online ? "bg-sage-soft text-sage-ink" : "bg-honey-soft text-honey-ink")} data-testid="asha-online">
        {online ? <Wifi className="size-4" /> : <CloudOff className="size-4" />}
        {online ? t("status.online") : t("status.offline")}
      </span>
      <LocaleSwitcher />
    </div>
  );

  return (
    <div className="mx-auto min-h-dvh max-w-[560px] pb-10">
      {header}
      {pending > 0 && screen.k !== "signin" && (
        <div className="mx-4 mb-3 flex items-center gap-3 rounded-lg bg-honey-soft p-3 text-honey-ink" data-testid="asha-queue">
          <CloudOff className="size-5 shrink-0" />
          <span className="flex-1 text-subhead font-medium">{t("status.waiting", { n: pending })}</span>
          <Button size="sm" variant="inverse" leadingIcon={<RefreshCw />} disabled={!online} onClick={() => void sync()}>
            {t("status.syncNow")}
          </Button>
        </div>
      )}
      <div className="px-4">
        {screen.k === "signin" && <SignIn onDone={async () => (await loadMothers(), setScreen({ k: "home" }))} online={online} />}
        {screen.k === "home" && (
          <Home
            mothers={mothers}
            fromCache={fromCache}
            locale={uiLocale}
            onOpen={(m) => setScreen(m.hasPin ? { k: "pin", m } : { k: "mother", m })}
            onEnrol={() => setScreen({ k: "enrol" })}
          />
        )}
        {screen.k === "enrol" && <Enrol online={online} onBack={() => setScreen({ k: "home" })} onDone={async () => (await loadMothers(), setScreen({ k: "home" }))} />}
        {screen.k === "pin" && <PinUnlock m={screen.m} online={online} onBack={() => setScreen({ k: "home" })} onOk={() => setScreen({ k: "mother", m: screen.m })} />}
        {screen.k === "mother" && <MotherHome m={screen.m} go={setScreen} />}
        {screen.k === "checkin" && <CheckIn m={screen.m} go={setScreen} />}
        {screen.k === "epds" && <Epds m={screen.m} go={setScreen} />}
        {screen.k === "saved" && (
          <Centered title={t("saved.title")} body={screen.queued ? t("saved.queued") : t("saved.online")} testId="asha-saved">
            <Button size="xl" block onClick={() => setScreen({ k: "mother", m: screen.m })}>
              {t("saved.again", { name: screen.m.name })}
            </Button>
          </Centered>
        )}
        {screen.k === "crisis" && <CrisisGuide m={screen.m} queued={screen.queued} onBack={() => setScreen({ k: "mother", m: screen.m })} />}
        {screen.k === "help" && <HelpNow m={screen.m} state={screen.state} go={setScreen} />}
      </div>
    </div>
  );
}

/* ---------------- sign in ---------------- */
function SignIn({ onDone, online }: { onDone: () => void; online: boolean }) {
  const t = useTranslations("asha.signin");
  const [name, setName] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  return (
    <div className="pt-8">
      <h1 className="font-display text-[44px] leading-[1.05] text-ink">{t("title")}</h1>
      <p className="mt-3 text-body text-ink-muted">{t("subtitle")}</p>
      <label className="mt-8 block text-headline text-ink" htmlFor="asha-name">
        {t("name")}
      </label>
      <input id="asha-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")} className="mt-2 h-16 w-full rounded-lg bg-surface-raised px-5 text-title-3 text-ink ring-1 ring-border focus:outline-2 focus:outline-focus" />
      {!online && <p className="mt-3 text-subhead text-honey-ink">{t("offlineNeedOnline")}</p>}
      <Button
        size="xl"
        block
        className="mt-6"
        loading={busy}
        disabled={!online || !name.trim()}
        onClick={async () => {
          setBusy(true);
          const r = await fetch("/api/auth/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role: "asha", name: name.trim() }) }).catch(() => null);
          setBusy(false);
          if (r?.ok) {
            cache.setSession({ name: name.trim() });
            onDone();
          }
        }}
      >
        {t("start")}
      </Button>
    </div>
  );
}

/* ---------------- my mothers ---------------- */
function Home({ mothers, fromCache, locale, onOpen, onEnrol }: { mothers: AshaMother[]; fromCache: boolean; locale: string; onOpen: (m: AshaMother) => void; onEnrol: () => void }) {
  const t = useTranslations("asha.home");
  return (
    <div>
      <h1 className="mb-1 mt-2 font-display text-[40px] leading-tight text-ink">{t("title")}</h1>
      {fromCache && <p className="mb-2 text-footnote text-ink-muted">{t("cached")}</p>}
      <div className="mt-4 grid grid-cols-2 gap-3">
        {mothers.map((m) => (
          <button key={m.id} type="button" onClick={() => onOpen(m)} data-testid="asha-mother" className="flex flex-col items-center gap-2 rounded-xl bg-surface p-4 text-center shadow-sm ring-1 ring-border transition-transform active:scale-[0.97]">
            <span className={cn("grid size-20 place-items-center rounded-full font-display text-[40px]", toneFor(m.id))}>{m.name.slice(0, 1).toUpperCase()}</span>
            <span className="text-title-3 font-semibold text-ink">{m.name}</span>
            <span className="text-footnote text-ink-muted">{t("weeks", { n: m.weeksPostpartum })}</span>
            <span className="text-caption text-ink-subtle">{m.lastCheckInAt ? t("last", { when: relTime(m.lastCheckInAt, locale) ?? "" }) : t("never")}</span>
            {m.needsVisit && <span className="rounded-pill bg-honey-soft px-2.5 py-1 text-caption font-semibold text-honey-ink">{t("needsVisit")}</span>}
          </button>
        ))}
        <button type="button" onClick={onEnrol} className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border-strong text-ink-muted">
          <Plus className="size-10" />
          <span className="text-headline">{t("enrol")}</span>
        </button>
      </div>
      {mothers.length === 0 && <p className="mt-4 text-center text-subhead text-ink-muted">{t("empty")}</p>}
    </div>
  );
}

/* ---------------- enrol (assisted) ---------------- */
const SCOPES = ["questionnaire", "voiceFeatures", "textJournal", "shareSnippets", "trustedContact"] as const;
function Enrol({ online, onBack, onDone }: { online: boolean; onBack: () => void; onDone: () => void }) {
  const t = useTranslations("asha.enrol");
  const tc = useTranslations("asha.consent");
  const tCommon = useTranslations("common");
  const { speak } = useSpeech();
  const [step, setStep] = React.useState<"form" | "pin" | "pin2" | "consent">("form");
  const uiLocale = useLocale() as Loc;
  const [f, setF] = React.useState({ name: "", locale: uiLocale, ageBand: "25-29", weeks: 2, region: "rural", literacy: "low" });
  const [pin, setPin] = React.useState("");
  const [pin2, setPin2] = React.useState("");
  const [err, setErr] = React.useState<string | null>(null);
  const [consent, setConsent] = React.useState<Record<string, boolean | undefined>>({});
  const [busy, setBusy] = React.useState(false);
  const set = (k: keyof typeof f, v: string | number) => setF((x) => ({ ...x, [k]: v }));

  if (step === "pin" || step === "pin2")
    return (
      <div>
        <Back onClick={() => setStep("form")} />
        <h2 className="font-display text-[34px] text-ink">{t("pinTitle")}</h2>
        <p className="mt-2 text-body text-ink-muted">{step === "pin" ? t("pinBody") : t("pinConfirm")}</p>
        {err && <p className="mt-2 text-subhead text-honey-ink">{err}</p>}
        <PinPad
          value={step === "pin" ? pin : pin2}
          onChange={step === "pin" ? setPin : setPin2}
          onComplete={(v) => {
            if (step === "pin") return setStep("pin2");
            if (v !== pin) {
              setErr(t("pinMismatch"));
              setPin("");
              setPin2("");
              return setStep("pin");
            }
            setErr(null);
            setStep("consent");
          }}
        />
      </div>
    );

  if (step === "consent")
    return (
      <div>
        <Back onClick={() => setStep("form")} />
        <h2 className="font-display text-[34px] text-ink">{t("consentTitle")}</h2>
        <p className="mt-1 text-subhead text-ink-muted">{t("consentBody")}</p>
        <div className="mt-4 space-y-3">
          {SCOPES.map((s) => (
            <div key={s} className="rounded-xl bg-surface p-4 ring-1 ring-border">
              <div className="flex items-start gap-3">
                <p className="flex-1 text-callout text-ink" lang={f.locale}>
                  {tc(s)}
                </p>
                <Button variant="ghost" size="icon" aria-label="Read aloud" onClick={() => speak(tc(s), f.locale)}>
                  <Volume2 />
                </Button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[true, false].map((v) => (
                  <button key={String(v)} type="button" aria-pressed={consent[s] === v} onClick={() => setConsent((c) => ({ ...c, [s]: v }))} className={cn("h-14 rounded-lg text-headline font-semibold ring-1", consent[s] === v ? (v ? "bg-sage text-white ring-sage" : "bg-ink text-ink-inverse ring-ink") : "bg-surface-raised text-ink ring-border")}>
                    {v ? tCommon("actions.yes") : tCommon("actions.no")}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        {!online && <p className="mt-3 text-subhead text-honey-ink">{t("needOnline")}</p>}
        <Button
          size="xl"
          block
          className="mt-5"
          loading={busy}
          disabled={!online || SCOPES.some((s) => consent[s] === undefined)}
          onClick={async () => {
            setBusy(true);
            const delivery = new Date(Date.now() - f.weeks * 7 * 86_400_000).toISOString().slice(0, 10);
            const r = await fetch("/api/mothers", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                displayName: f.name.trim(),
                locale: f.locale,
                ageBand: f.ageBand,
                region: f.region,
                literacyProxy: f.literacy,
                deliveryDate: delivery,
                pin,
                enrolledBy: "asha",
                consent: { questionnaire: !!consent.questionnaire, textJournal: !!consent.textJournal, voiceFeatures: !!consent.voiceFeatures, transcripts: false, wearable: false, shareSnippets: !!consent.shareSnippets, research: false, trustedContact: !!consent.trustedContact },
              }),
            }).catch(() => null);
            setBusy(false);
            if (r?.ok) {
              const j = (await r.json()) as { motherId: string };
              await rememberPin(j.motherId, pin);
              onDone();
            }
          }}
          data-testid="asha-enrol-save"
        >
          {t("save")}
        </Button>
      </div>
    );

  return (
    <div>
      <Back onClick={onBack} />
      <h2 className="font-display text-[34px] text-ink">{t("title")}</h2>
      <label className="mt-4 block text-headline text-ink" htmlFor="m-name">
        {t("name")}
      </label>
      <input id="m-name" value={f.name} onChange={(e) => set("name", e.target.value)} className="mt-2 h-14 w-full rounded-lg bg-surface-raised px-4 text-title-3 ring-1 ring-border" />
      <Choice label={t("language")} value={f.locale} onChange={(v) => set("locale", v)} opts={[["hi", "हिन्दी"], ["kn", "ಕನ್ನಡ"], ["en", "English"]]} />
      <Choice label={t("age")} value={f.ageBand} onChange={(v) => set("ageBand", v)} opts={[["<20", "<20"], ["20-24", "20–24"], ["25-29", "25–29"], ["30-34", "30–34"], ["35+", "35+"]]} />
      <Choice label={t("delivery")} value={String(f.weeks)} onChange={(v) => set("weeks", Number(v))} opts={[["0", t("deliveryOpts.w0")], ["2", t("deliveryOpts.w2")], ["4", t("deliveryOpts.w4")], ["8", t("deliveryOpts.w8")]]} />
      <Choice label={t("place")} value={f.region} onChange={(v) => set("region", v)} opts={[["rural", t("rural")], ["urban", t("urban")]]} />
      <Choice label={t("reading")} value={f.literacy} onChange={(v) => set("literacy", v)} opts={[["low", t("readLow")], ["medium", t("readMed")], ["high", t("readHigh")]]} />
      <Button size="xl" block className="mt-6" disabled={!f.name.trim()} onClick={() => setStep("pin")} data-testid="asha-enrol-next">
        {t("next")}
      </Button>
    </div>
  );
}

function Choice({ label, value, onChange, opts }: { label: string; value: string; onChange: (v: string) => void; opts: [string, string][] }) {
  return (
    <fieldset className="mt-5">
      <legend className="text-headline text-ink">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {opts.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cn("h-12 rounded-pill px-5 text-callout font-medium ring-1", value === v ? "bg-ink text-ink-inverse ring-ink" : "bg-surface-raised text-ink ring-border")}>
            {l}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/* ---------------- PIN ---------------- */
function PinPad({ value, onChange, onComplete }: { value: string; onChange: (v: string) => void; onComplete: (v: string) => void }) {
  const t = useTranslations("asha.pin");
  const press = (d: string) => {
    if (value.length >= 4) return;
    const v = value + d;
    onChange(v);
    if (v.length === 4) setTimeout(() => onComplete(v), 120);
  };
  return (
    <div className="mt-6">
      <div className="mb-6 flex justify-center gap-4" aria-live="polite" aria-label={`${value.length} of 4`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("size-5 rounded-full ring-2 ring-ink", i < value.length && "bg-ink")} />
        ))}
      </div>
      <div className="mx-auto grid max-w-[320px] grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((d) =>
          d === "" ? (
            <span key="blank" />
          ) : (
            <button
              key={d}
              type="button"
              data-testid={`pin-${d}`}
              aria-label={d === "del" ? t("delete") : d}
              onClick={() => (d === "del" ? onChange(value.slice(0, -1)) : press(d))}
              className="grid h-20 place-items-center rounded-full bg-surface-raised font-display text-[38px] text-ink shadow-sm ring-1 ring-border active:scale-95"
            >
              {d === "del" ? <Delete className="size-7" /> : d}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

function PinUnlock({ m, online, onBack, onOk }: { m: AshaMother; online: boolean; onBack: () => void; onOk: () => void }) {
  const t = useTranslations("asha.pin");
  const [v, setV] = React.useState("");
  const [msg, setMsg] = React.useState<string | null>(null);
  const check = async (pin: string) => {
    if (online) {
      const r = await fetch("/api/asha/verify-pin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ motherId: m.id, pin }) }).catch(() => null);
      if (r) {
        const j = (await r.json().catch(() => ({}))) as { ok?: boolean; locked?: boolean; attemptsLeft?: number };
        if (j.ok) {
          await rememberPin(m.id, pin);
          return onOk();
        }
        setV("");
        return setMsg(j.locked ? t("locked") : t("wrong", { n: j.attemptsLeft ?? 0 }));
      }
    }
    const off = await checkPinOffline(m.id, pin);
    setV("");
    if (off === true) return onOk();
    setMsg(off === null ? t("offlineUnknown") : t("wrong", { n: 1 }));
  };
  return (
    <div>
      <Back onClick={onBack} label={t("cancel")} />
      <div className="flex flex-col items-center text-center">
        <span className={cn("grid size-20 place-items-center rounded-full font-display text-[40px]", toneFor(m.id))}>{m.name.slice(0, 1)}</span>
        <h2 className="mt-3 font-display text-[30px] leading-tight text-ink">{t("title", { name: m.name })}</h2>
        <p className="mt-1 text-body text-ink-muted">{t("body", { name: m.name })}</p>
        {msg && <p className="mt-2 rounded-md bg-honey-soft px-3 py-2 text-subhead text-honey-ink">{msg}</p>}
      </div>
      <PinPad value={v} onChange={setV} onComplete={(p) => void check(p)} />
    </div>
  );
}

/* ---------------- mother screen ---------------- */
function MotherHome({ m, go }: { m: AshaMother; go: (s: Screen) => void }) {
  const t = useTranslations("asha.mother");
  return (
    <div>
      <div className="mt-2 flex items-center gap-4">
        <span className={cn("grid size-16 place-items-center rounded-full font-display text-[32px]", toneFor(m.id))}>{m.name.slice(0, 1)}</span>
        <div>
          <p className="text-footnote font-semibold uppercase tracking-[0.08em] text-ink-muted">{t("today")}</p>
          <h2 className="font-display text-[36px] leading-tight text-ink">{m.name}</h2>
        </div>
      </div>
      <div className="mt-6 grid gap-3">
        <BigTile icon={<Smile />} title={t("checkin")} desc={t("checkinDesc")} onClick={() => go({ k: "checkin", m })} tone="bg-accent-soft text-accent-soft-ink" testId="asha-start-checkin" />
        <BigTile icon={<ClipboardList />} title={t("epds")} desc={t("epdsDesc")} onClick={() => go({ k: "epds", m })} tone="bg-lilac-soft text-lilac-ink" />
        <BigTile icon={<HeartHandshake />} title={t("urgent")} desc={t("urgentDesc")} onClick={() => go({ k: "help", m, state: "confirm" })} tone="bg-accent text-accent-ink" testId="asha-urgent" />
      </div>
      <Button variant="outline" size="lg" block className="mt-6" leadingIcon={<Lock />} onClick={() => go({ k: "home" })}>
        {t("lock")}
      </Button>
    </div>
  );
}

function BigTile({ icon, title, desc, onClick, tone, testId }: { icon: React.ReactNode; title: string; desc: string; onClick: () => void; tone: string; testId?: string }) {
  return (
    <button type="button" onClick={onClick} data-testid={testId} className={cn("flex items-center gap-4 rounded-xl p-5 text-left shadow-sm active:scale-[0.98]", tone)}>
      <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white/40 [&_svg]:size-8">{icon}</span>
      <span>
        <span className="block text-title-3 font-semibold">{title}</span>
        <span className="block text-subhead opacity-85">{desc}</span>
      </span>
    </button>
  );
}

/* ---------------- assisted check-in ---------------- */
const RATE_ICONS = {
  mood: [Smile, Smile, Smile, Smile, Smile],
  sleep: [Moon, Moon, Moon, Moon, Moon],
  energy: [BatteryLow, BatteryLow, BatteryMedium, BatteryFull, BatteryFull],
} as const;
function CheckIn({ m, go }: { m: AshaMother; go: (s: Screen) => void }) {
  const t = useTranslations("asha.rate");
  const uiLocale = useLocale() as Loc;
  const { speak, hasVoice } = useSpeech();
  const [r, setR] = React.useState<{ mood?: number; sleep?: number; energy?: number }>({});
  const [notes, setNotes] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const submit = async () => {
    setBusy(true);
    // On-device safety screen BEFORE anything is queued or sent.
    const crisis = notes.trim() ? assessTextSync(notes).crisis : false;
    const res = await sendOrQueue(
      "/api/checkins",
      { motherId: m.id, at: new Date().toISOString(), mode: "asha", source: "asha", ...r, ...(notes.trim() ? { text: notes.trim() } : {}) },
      `Check-in · ${m.name}`,
    );
    setBusy(false);
    // Server-side screen (lexicon + classifier + LLM judge) can catch what the on-device lexicon misses.
    const serverCrisis = !!(res.response as { crisis?: boolean } | undefined)?.crisis;
    go(crisis || serverCrisis ? { k: "crisis", m, queued: res.queued } : { k: "saved", m, queued: res.queued });
  };
  return (
    <div>
      <Back onClick={() => go({ k: "mother", m })} />
      {(["mood", "sleep", "energy"] as const).map((k) => (
        <section key={k} className="mb-5 rounded-xl bg-surface p-4 ring-1 ring-border">
          <div className="flex items-center gap-2">
            <h3 className="flex-1 text-title-3 text-ink">{t(k)}</h3>
            <Button variant="ghost" size="icon" aria-label={t("listen")} onClick={() => speak(t(k), uiLocale)}>
              <Volume2 />
            </Button>
          </div>
          <div className="mt-3 grid grid-cols-5 gap-2" role="radiogroup" aria-label={t(k)}>
            {RATE_ICONS[k].map((Icon, i) => (
              <button key={i} type="button" role="radio" aria-checked={r[k] === i + 1} aria-label={`${i + 1}`} data-testid={`rate-${k}-${i + 1}`} onClick={() => setR((x) => ({ ...x, [k]: i + 1 }))} className={cn("grid h-16 place-items-center rounded-lg ring-1", r[k] === i + 1 ? "bg-accent text-accent-ink ring-accent" : "bg-surface-raised text-ink-muted ring-border")} style={{ opacity: r[k] === i + 1 ? 1 : 0.55 + i * 0.1 }}>
                <Icon className="size-7" strokeWidth={1.5 + i * 0.25} />
              </button>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-caption text-ink-muted">
            <span>{t("low")}</span>
            <span>{t("high")}</span>
          </div>
        </section>
      ))}
      {!hasVoice(uiLocale) && uiLocale !== "en" && <p className="mb-3 text-footnote text-ink-muted">{t("noVoice")}</p>}
      <label className="text-headline text-ink" htmlFor="asha-notes">
        {t("notes")}
      </label>
      <textarea id="asha-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("notesPlaceholder")} rows={3} className="mt-2 w-full rounded-lg bg-surface-raised p-4 text-callout ring-1 ring-border" />
      <Button size="xl" block className="mt-5" loading={busy} disabled={!r.mood || !r.sleep || !r.energy} onClick={() => void submit()} data-testid="asha-submit-checkin">
        {t("submit")}
      </Button>
    </div>
  );
}

/* ---------------- weekly EPDS (assisted, read aloud) ---------------- */
function Epds({ m, go }: { m: AshaMother; go: (s: Screen) => void }) {
  const t = useTranslations("asha.epds");
  const [qLocale, setQLocale] = React.useState<Loc>((m.locale as Loc) in EPDS_FORMS ? (m.locale as Loc) : "en");
  const form = EPDS_FORMS[qLocale];
  const { speak } = useSpeech();
  const [i, setI] = React.useState(0);
  const [answers, setAnswers] = React.useState<number[]>([]);
  const item = form.items[i]!;
  const choose = async (score: number) => {
    const next = [...answers.slice(0, i), score];
    setAnswers(next);
    if (i < form.items.length - 1) return setI(i + 1);
    const crisis = assessEpds(next).crisis; // deterministic, on-device
    const res = await sendOrQueue("/api/epds", { motherId: m.id, at: new Date().toISOString(), items: next, locale: form.locale }, `EPDS · ${m.name}`);
    go(crisis ? { k: "crisis", m, queued: res.queued } : { k: "saved", m, queued: res.queued });
  };
  return (
    <div>
      <Back onClick={() => (i ? setI(i - 1) : go({ k: "mother", m }))} label={t("back")} />
      <p className="text-footnote font-semibold uppercase tracking-[0.08em] text-ink-muted">{t("of", { n: i + 1, total: form.items.length })}</p>
      {!form.validated && <p className="mt-1 text-caption text-honey-ink">{t("unvalidated")}</p>}
      <div className="mt-3 flex gap-2" role="group" aria-label="Question language">
        {([["en", "English"], ["hi", "हिन्दी"], ["kn", "ಕನ್ನಡ"]] as const).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setQLocale(k)}
            aria-pressed={qLocale === k}
            className={cn("min-h-11 rounded-full px-4 text-callout ring-1", qLocale === k ? "bg-ink text-ink-inverse ring-ink" : "bg-surface-raised text-ink ring-border")}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-subhead text-ink-muted" lang={form.locale}>
        {form.stem}
      </p>
      <div className="mt-1 flex items-start gap-2">
        <h3 className="flex-1 font-display text-[30px] leading-[1.25] text-ink" lang={form.locale}>
          {item.text}
        </h3>
        <Button variant="soft" size="icon-lg" aria-label="Read aloud" onClick={() => speak(`${item.text}. ${item.options.map((o) => o.label).join(". ")}`, form.locale)}>
          <Volume2 />
        </Button>
      </div>
      <div className="mt-5 grid gap-2.5">
        {item.options.map((o) => (
          <button key={o.label} type="button" onClick={() => void choose(o.score)} className={cn("min-h-16 rounded-lg px-5 py-3 text-left text-headline ring-1", answers[i] === o.score ? "bg-ink text-ink-inverse ring-ink" : "bg-surface-raised text-ink ring-border")} lang={form.locale}>
            {o.label}
          </button>
        ))}
      </div>
      <p className="mt-6 text-caption text-ink-subtle">{form.copyright}</p>
    </div>
  );
}

/* ---------------- crisis guidance for the ASHA ---------------- */
function CrisisGuide({ m, queued, onBack }: { m: AshaMother; queued: boolean; onBack: () => void }) {
  const t = useTranslations("asha.crisis");
  const h = useHelplines();
  return (
    <div className="pt-4 text-center" data-testid="asha-crisis">
      <h2 className="font-display text-[44px] leading-tight text-ink">{t("title")}</h2>
      <p className="mt-2 text-body text-ink-muted">{t("body")}</p>
      <CallLinks h={h} />
      <p className="mt-4 rounded-lg bg-lilac-soft p-4 text-subhead text-lilac-ink">{queued ? t("careTeamQueued") : t("careTeam")}</p>
      <Button variant="outline" size="lg" block className="mt-4" onClick={onBack}>
        {t("back")} · {m.name}
      </Button>
    </div>
  );
}

function CallLinks({ h }: { h: ReturnType<typeof useHelplines> }) {
  const t = useTranslations("asha.crisis");
  return (
    <div className="mt-5 grid gap-3 text-left">
      <a href={`tel:${h.tele.tel}`} className="flex items-center gap-4 rounded-xl bg-accent p-5 text-accent-ink shadow-md">
        <Phone className="size-8 shrink-0" />
        <span className="text-title-3 font-semibold">{t("call", { n: h.tele.display })}</span>
      </a>
      <a href={`tel:${h.emergency.tel}`} className="flex items-center gap-4 rounded-xl bg-surface-sunken p-5 text-ink">
        <Siren className="size-8 shrink-0 text-accent" />
        <span className="text-headline font-semibold">{t("emergency", { n: h.emergency.display })}</span>
      </a>
    </div>
  );
}

/* ---------------- one-tap urgent help ---------------- */
function HelpNow({ m, state, go }: { m: AshaMother; state: "confirm" | "sent" | "queued"; go: (s: Screen) => void }) {
  const t = useTranslations("asha.help");
  const tc = useTranslations("common.actions");
  const h = useHelplines();
  const [busy, setBusy] = React.useState(false);
  return (
    <div className="pt-4">
      <Back onClick={() => go({ k: "mother", m })} />
      {state === "confirm" ? (
        <>
          <h2 className="font-display text-[34px] leading-tight text-ink">{t("confirm")}</h2>
          <Button
            size="xl"
            block
            className="mt-6"
            loading={busy}
            data-testid="asha-urgent-send"
            onClick={async () => {
              setBusy(true);
              const r = await sendOrQueue("/api/help-now", { motherId: m.id }, `Urgent help · ${m.name}`);
              setBusy(false);
              go({ k: "help", m, state: r.queued ? "queued" : "sent" });
            }}
          >
            {t("send")}
          </Button>
          <Button variant="ghost" size="lg" block className="mt-2" onClick={() => go({ k: "mother", m })}>
            {tc("cancel")}
          </Button>
        </>
      ) : (
        <p className="text-title-3 text-ink" data-testid="asha-urgent-done">
          {state === "sent" ? t("sent") : t("queued")}
        </p>
      )}
      <CallLinks h={h} />
    </div>
  );
}

/* ---------------- bits ---------------- */
function Back({ onClick, label }: { onClick: () => void; label?: string }) {
  const tc = useTranslations("common.actions");
  return (
    <button type="button" onClick={onClick} className="mb-3 flex h-11 items-center gap-1 text-headline text-accent">
      <ChevronLeft className="size-6" /> {label ?? tc("back")}
    </button>
  );
}

function Centered({ title, body, children, testId }: { title: string; body: string; children: React.ReactNode; testId?: string }) {
  return (
    <div className="pt-16 text-center" data-testid={testId}>
      <div className="mx-auto mb-6 size-28 rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--mm-orb-1),var(--mm-orb-2)_60%,var(--mm-orb-3))] opacity-90" />
      <h2 className="font-display text-[44px] text-ink">{title}</h2>
      <p className="mx-auto mt-2 max-w-[320px] text-body text-ink-muted">{body}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
