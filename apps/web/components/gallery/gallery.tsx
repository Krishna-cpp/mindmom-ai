"use client";

import {
  Bell,
  CalendarHeart,
  ChevronLeft,
  Globe,
  HeartHandshake,
  Home,
  Inbox,
  Mic,
  MoonStar,
  Phone,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import * as React from "react";
import { Logo, LogoMark } from "../brand/logo";
import { CrisisButton, HELPLINES } from "../crisis/crisis-support";
import { LocaleSwitcher } from "../i18n/locale-switcher";
import { LargeTitleHeader } from "../ios/large-title";
import { GroupedList, ListRow } from "../ios/list";
import { PhoneFrame } from "../ios/phone-frame";
import { Sheet } from "../ios/sheet";
import { TabBar } from "../ios/tab-bar";
import { Reveal } from "../motion/reveal";
import { Orb, OrbFallback, type OrbMood } from "../orb/orb";
import { ThemeScope, type ThemeName } from "../theme";
import { Button } from "../ui/button";
import { Card, CardDescription, CardEyebrow, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { Chip, TierChip } from "../ui/chip";
import { CommandPalette } from "../ui/command-palette";
import { Dialog } from "../ui/dialog";
import { EmptyState } from "../ui/empty-state";
import { Field, Input, Textarea } from "../ui/input";
import { Kbd } from "../ui/kbd";
import { SegmentedControl } from "../ui/segmented-control";
import { Skeleton, SkeletonCard, SkeletonChart, SkeletonListRow, SkeletonText } from "../ui/skeleton";
import { Switch } from "../ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { toast } from "../ui/toaster";
import { ToggleRow } from "../ui/toggle-row";

/* ------------------------------------------------------------------ helpers */

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border py-10">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-title-1 text-ink">{title}</h2>
        {note && <p className="text-right text-footnote text-ink-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 font-mono text-caption uppercase tracking-[0.08em] text-ink-muted">{children}</p>;
}

const SWATCHES = [
  "bg",
  "surface",
  "surface-raised",
  "surface-sunken",
  "ink",
  "ink-muted",
  "ink-subtle",
  "border",
  "border-strong",
  "accent",
  "accent-soft",
  "sage",
  "sage-soft",
  "lilac",
  "lilac-soft",
  "honey-soft",
  "focus",
  "orb-1",
  "orb-2",
  "orb-3",
  "orb-4",
];
const TIERS = ["tier-low", "tier-watch", "tier-elevated", "tier-urgent"];

/* ------------------------------------------------------------------ per-theme showcase */

function Showcase({ theme }: { theme: ThemeName }) {
  const mother = theme === "mother";
  const [seg, setSeg] = React.useState<"day" | "week" | "month">("week");
  const [sw, setSw] = React.useState(true);
  const [consent, setConsent] = React.useState({ voice: true, share: false, research: false });
  const [sheet, setSheet] = React.useState(false);
  const [dialog, setDialog] = React.useState(false);
  const [cmd, setCmd] = React.useState(false);
  const [filters, setFilters] = React.useState<string[]>(["sleep"]);
  const [mood, setMood] = React.useState<OrbMood>("calm");
  const [amp, setAmp] = React.useState(0);
  const [loading, setLoading] = React.useState(false);

  return (
    <ThemeScope theme={theme} className="min-w-0 rounded-2xl px-5 pb-6 ring-1 ring-border sm:px-8">
      <div className="flex items-center justify-between gap-3 py-6">
        <p className="font-mono text-footnote uppercase tracking-[0.1em] text-ink-muted">
          data-theme=&quot;{theme}&quot;
        </p>
        <Chip tone={mother ? "accent" : "lilac"} size="sm">
          {mother ? "Mother · light" : "Clinic · dark"}
        </Chip>
      </div>

      <Section id={`${theme}-color`} title="Colour" note="semantic tokens → bg-*, text-*, ring-*">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {SWATCHES.map((s) => (
            <div key={s} className="overflow-hidden rounded-md ring-1 ring-border">
              <div className="h-12" style={{ background: `var(--mm-${s})` }} />
              <p className="truncate bg-surface px-2 py-1.5 font-mono text-[10.5px] text-ink-muted">{s}</p>
            </div>
          ))}
          {!mother &&
            TIERS.map((s) => (
              <div key={s} className="overflow-hidden rounded-md ring-1 ring-border">
                <div className="h-12" style={{ background: `var(--mm-${s})` }} />
                <p className="truncate bg-surface px-2 py-1.5 font-mono text-[10.5px] text-ink-muted">{s}</p>
              </div>
            ))}
        </div>
        {mother && (
          <p className="mt-3 text-footnote text-ink-muted">Tier colours are clinic-only. The mother side never uses red.</p>
        )}
      </Section>

      <Section id={`${theme}-type`} title="Type">
        <div className="flex flex-col gap-3">
          <p className="font-display text-display-lg leading-none">
            How are you, <em className="text-accent">really?</em>
          </p>
          <p className="font-display text-large-title">Large title · Instrument Serif</p>
          <p className="text-title-2 font-semibold">Title 2 · Inter Tight 600</p>
          <p className="text-headline font-semibold">Headline 17 · semibold</p>
          <p className="text-body text-ink">Body 17/26 — A minute a day to check in with yourself.</p>
          <p className="text-subhead text-ink-muted">Subhead 15 · muted — Your voice stays on this phone.</p>
          <p className="text-footnote text-ink-muted">Footnote 13 · Caption 12 · Mono for data: <span className="font-mono">EPDS 0–30</span></p>
          <p lang="hi" className="text-body">हिन्दी: आज का हाल-चाल — आपकी आवाज़ इसी फ़ोन पर रहती है।</p>
          <p lang="kn" className="text-body">ಕನ್ನಡ: ಇಂದಿನ ಕ್ಷೇಮ ವಿಚಾರಣೆ — ನಿಮ್ಮ ಧ್ವನಿ ಈ ಫೋನ್‌ನಲ್ಲೇ ಇರುತ್ತದೆ.</p>
        </div>
      </Section>

      <Section id={`${theme}-buttons`} title="Button" note="press = spring scale .97">
        <Label>variant</Label>
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="soft">Soft</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="inverse">Inverse</Button>
          <Button variant="destructive-soft">Delete my data</Button>
        </div>
        <Label>
          <span className="mt-6 block">size · state</span>
        </Label>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button size="icon" variant="secondary" aria-label="Settings">
            <Settings />
          </Button>
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 1600);
            }}
          >
            {loading ? "Saving" : "Tap to load"}
          </Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="mt-6">
          <Button size="xl" block leadingIcon={<Mic />}>
            Start today&apos;s check-in
          </Button>
        </div>
      </Section>

      <Section id={`${theme}-chips`} title="Chip · Kbd">
        <div className="flex flex-wrap gap-2">
          <Chip>Neutral</Chip>
          <Chip tone="accent">Accent</Chip>
          <Chip tone="sage" dot>
            Steady
          </Chip>
          <Chip tone="lilac">Reflective</Chip>
          <Chip tone="honey">Worth a look</Chip>
          <Chip tone="outline">Outline</Chip>
        </div>
        <Label>
          <span className="mt-5 block">toggle chips</span>
        </Label>
        <div className="flex flex-wrap gap-2">
          {["sleep", "feeding", "energy", "support"].map((f) => (
            <Chip
              key={f}
              selected={filters.includes(f)}
              onClick={() => setFilters((x) => (x.includes(f) ? x.filter((y) => y !== f) : [...x, f]))}
            >
              {f}
            </Chip>
          ))}
        </div>
        {!mother && (
          <>
            <Label>
              <span className="mt-5 block">risk tiers (clinic only · colour + dot + word)</span>
            </Label>
            <div className="flex flex-wrap gap-2">
              <TierChip tier="low" label="Steady" />
              <TierChip tier="watch" label="Watch" />
              <TierChip tier="elevated" label="Elevated" />
              <TierChip tier="urgent" label="Contact today" />
            </div>
          </>
        )}
        <div className="mt-5 flex items-center gap-1.5 text-subhead text-ink-muted">
          Press <Kbd>⌘</Kbd>
          <Kbd>K</Kbd> to search · <Kbd>J</Kbd>/<Kbd>K</Kbd> to move · <Kbd>E</Kbd> escalate
        </div>
      </Section>

      <Section id={`${theme}-cards`} title="Card">
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardEyebrow>surface</CardEyebrow>
              <CardTitle>Today&apos;s check-in</CardTitle>
              <CardDescription>Takes about a minute.</CardDescription>
            </CardHeader>
            <CardFooter className="mt-0">
              <Button size="sm">Begin</Button>
            </CardFooter>
          </Card>
          <Card variant="raised" interactive>
            <CardEyebrow>raised · interactive</CardEyebrow>
            <CardTitle className="mt-2">Hover / press me</CardTitle>
          </Card>
          <Card variant="accent">
            <CardEyebrow>accent</CardEyebrow>
            <p className="mt-2 font-display text-title-2">You checked in today.</p>
          </Card>
          <Card variant="sage">
            <CardEyebrow>sage</CardEyebrow>
            <p className="mt-2 font-display text-title-2">Steady this week.</p>
          </Card>
          <Card variant="lilac">
            <CardEyebrow>lilac</CardEyebrow>
            <p className="mt-2 font-display text-title-2">A reflective day.</p>
          </Card>
          <Card variant="sunken">
            <CardEyebrow>sunken</CardEyebrow>
            <p className="mt-2 text-subhead text-ink-muted">Wells, inputs, quiet groups.</p>
          </Card>
        </div>
      </Section>

      <Section id={`${theme}-controls`} title="Controls">
        <Label>segmented control</Label>
        <SegmentedControl
          aria-label="Range"
          value={seg}
          onValueChange={setSeg}
          options={[
            { value: "day", label: "Day" },
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
          ]}
        />
        <div className="mt-6 flex items-center gap-4">
          <Switch id={`${theme}-sw`} checked={sw} onCheckedChange={setSw} />
          <label htmlFor={`${theme}-sw`} className="text-callout">
            Gentle reminders {sw ? "on" : "off"}
          </label>
        </div>
        <div className="mt-6 grid gap-4">
          <Field label="What should we call you?" htmlFor={`${theme}-name`} hint="A nickname is fine.">
            <Input id={`${theme}-name`} placeholder="Your name or a nickname" />
          </Field>
          <Field label="Anything on your mind?" htmlFor={`${theme}-ta`} error={mother ? undefined : "Note is required to escalate."}>
            <Textarea id={`${theme}-ta`} placeholder="Write what's on your mind…" aria-invalid={!mother || undefined} />
          </Field>
        </div>
        <div className="mt-6">
          <Tabs defaultValue="trend">
            <TabsList>
              <TabsTrigger value="trend">Trend</TabsTrigger>
              <TabsTrigger value="answers">Answers</TabsTrigger>
              <TabsTrigger value="notes">Notes</TabsTrigger>
            </TabsList>
            <TabsContent value="trend">
              <SkeletonChart height={96} />
            </TabsContent>
            <TabsContent value="answers">
              <SkeletonText />
            </TabsContent>
            <TabsContent value="notes">
              <p className="text-subhead text-ink-muted">No notes yet.</p>
            </TabsContent>
          </Tabs>
        </div>
      </Section>

      <Section id={`${theme}-consent`} title="ToggleRow (consent)" note="what · why · who · how long">
        <div className="flex flex-col gap-3">
          <ToggleRow
            icon={<Mic />}
            title="Voice check-ins"
            description="Understand how I sound — on this phone only"
            checked={consent.voice}
            onCheckedChange={(v) => setConsent((c) => ({ ...c, voice: v }))}
            defaultExpanded={mother}
            details={{
              what: "Pace, pauses, pitch range and energy of your voice — computed on your phone.",
              why: "To notice gentle changes from your own usual, over days.",
              who: "Only the numbers reach your care team. Never the recording.",
              howLong: "Numbers kept for 12 months, then deleted. Recordings are never stored.",
            }}
          />
          <ToggleRow
            icon={<Share2 />}
            title="Share summaries with my care team"
            checked={consent.share}
            onCheckedChange={(v) => setConsent((c) => ({ ...c, share: v }))}
            details={{ what: "Weekly summary", why: "So they can reach out", who: "Your named clinician", howLong: "Until you turn it off" }}
          />
          <ToggleRow
            icon={<ShieldCheck />}
            title="Safety alerts"
            description="Always on — so someone can reach you if you may be unsafe."
            checked
            locked
          />
        </div>
      </Section>

      <Section id={`${theme}-overlays`} title="Sheet · Dialog · Command · Toast">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setSheet(true)}>
            Open bottom sheet
          </Button>
          <Button variant="secondary" onClick={() => setDialog(true)}>
            Open dialog
          </Button>
          <Button variant="secondary" onClick={() => setCmd(true)} trailingIcon={<Kbd>⌘K</Kbd>}>
            Command palette
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast.success("Saved", { description: mother ? "See you tomorrow." : "Escalation logged to audit trail." })}
          >
            Toast
          </Button>
          <CrisisButton onRequestCareTeam={() => new Promise((r) => setTimeout(r, 900))} />
        </div>
        <Sheet
          open={sheet}
          onOpenChange={setSheet}
          title="How did you sleep?"
          description="In whatever bits you got. Drag down to close."
          footer={
            <Button block size="lg" onClick={() => setSheet(false)}>
              Continue
            </Button>
          }
        >
          <div className="grid grid-cols-5 gap-2">
            {["😣", "😕", "😐", "🙂", "😊"].map((e) => (
              <button
                key={e}
                type="button"
                className="grid aspect-square place-items-center rounded-lg bg-surface-sunken text-3xl transition-transform active:scale-95"
              >
                {e}
              </button>
            ))}
          </div>
          <SkeletonText className="mt-6" lines={4} />
        </Sheet>
        <Dialog
          open={dialog}
          onOpenChange={setDialog}
          title="Delete my data?"
          description="This removes your check-ins from this phone and asks your care team's system to erase them."
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialog(false)}>
                Cancel
              </Button>
              <Button variant="destructive-soft" onClick={() => setDialog(false)}>
                Delete
              </Button>
            </>
          }
        />
        <CommandPalette
          open={cmd}
          onOpenChange={setCmd}
          groups={[
            {
              heading: "Jump to",
              items: [
                { id: "q", label: "Today's queue", icon: <Inbox />, shortcut: ["G", "Q"], onSelect: () => toast("Queue") },
                { id: "m", label: "All mothers", icon: <Users />, shortcut: ["G", "M"], onSelect: () => toast("Mothers") },
                { id: "a", label: "Alerts", icon: <Bell />, onSelect: () => toast("Alerts") },
              ],
            },
            {
              heading: "Mothers",
              items: [
                { id: "p1", label: "Mother · 6 weeks", hint: "Elevated · Ward 4", icon: <User />, onSelect: () => toast("Opened") },
                { id: "p2", label: "Mother · 3 weeks", hint: "Watch · PHC Hosakote", icon: <User />, onSelect: () => toast("Opened") },
              ],
            },
          ]}
          footer="↑↓ to navigate · ↵ to open · esc to close"
        />
      </Section>

      <Section id={`${theme}-loading`} title="Skeleton · EmptyState">
        <div className="grid gap-4 sm:grid-cols-2">
          <SkeletonCard />
          <div className="rounded-xl bg-surface p-4 ring-1 ring-border/70">
            <SkeletonListRow />
            <SkeletonListRow />
            <div className="flex items-center gap-3 py-3">
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        </div>
        <Card className="mt-4" padding="none">
          <EmptyState
            visual={mother ? <OrbFallback size={88} /> : <Inbox />}
            title={mother ? "Your pattern will appear soon" : "Queue is clear"}
            description={mother ? "After a few check-ins, you'll see your weeks here." : "No one needs a call right now. New flags appear here in real time."}
            action={<Button variant="secondary" size="sm">{mother ? "Check in now" : "View all mothers"}</Button>}
          />
        </Card>
      </Section>

      <Section id={`${theme}-orb`} title="The Breathing Orb" note="WebGL · CSS fallback">
        <div className="grid items-center gap-6 sm:grid-cols-[1fr_1fr]">
          <div className="mx-auto aspect-square w-full max-w-[280px]">
            <Orb mood={mood} amplitude={amp} />
          </div>
          <div className="flex flex-col gap-4">
            <SegmentedControl
              aria-label="Mood"
              size="sm"
              value={mood}
              onValueChange={setMood}
              options={(["calm", "listening", "success", "loading"] as const).map((m) => ({ value: m, label: m }))}
            />
            <label className="flex flex-col gap-2 text-footnote text-ink-muted">
              amplitude {amp.toFixed(2)}
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={amp}
                onChange={(e) => setAmp(parseFloat(e.target.value))}
                className="accent-[var(--mm-accent)]"
              />
            </label>
            <div className="flex items-center gap-4">
              <OrbFallback size={56} mood={mood} />
              <OrbFallback size={40} still />
              <LogoMark size={36} />
              <span className="text-footnote text-ink-muted">fallback · still · mark</span>
            </div>
          </div>
        </div>
      </Section>
    </ThemeScope>
  );
}

/* ------------------------------------------------------------------ phone demo */

function MotherPhoneDemo() {
  const viewport = React.useRef<HTMLDivElement>(null);
  return (
    <PhoneFrame viewportRef={viewport} label="LargeTitleHeader · GroupedList · TabBar" scale={0.82}>
      <div className="min-h-full pb-28">
        <LargeTitleHeader
          scrollContainer={viewport}
          title="Good evening, Asha"
          subtitle="Week 6 with your baby"
          leading={
            <Button size="icon" variant="ghost" aria-label="Back">
              <ChevronLeft />
            </Button>
          }
          trailing={<CrisisButton size="sm" className="h-9 px-3 text-footnote" label="Support" />}
        />
        <div className="flex flex-col gap-5 pt-2">
          <div className="px-4">
            <Card variant="raised" padding="lg" className="overflow-hidden">
              <div className="absolute -right-10 -top-10 size-40 opacity-90">
                <OrbFallback size={160} />
              </div>
              <CardEyebrow className="text-accent">Today</CardEyebrow>
              <p className="mt-2 max-w-[11ch] font-display text-[1.9rem] leading-[1.05]">Today&apos;s check-in</p>
              <p className="mt-2 text-subhead text-ink-muted">Takes about a minute</p>
              <Button className="mt-5" leadingIcon={<Mic />}>
                Tap to talk
              </Button>
            </Card>
          </div>
          <GroupedList header="Support" footer="Calls are free and confidential, 24×7.">
            <ListRow icon={<Phone />} title="Tele-MANAS" value={HELPLINES.teleManas.display} href={`tel:${HELPLINES.teleManas.tel}`} />
            <ListRow icon={<HeartHandshake />} iconTone="lilac" title="Ask my care team to call" onClick={() => toast("Requested")} />
          </GroupedList>
          <GroupedList header="You">
            <ListRow icon={<Globe />} iconTone="sage" title="Language" value="हिन्दी" onClick={() => {}} />
            <ListRow icon={<MoonStar />} iconTone="neutral" title="Quiet hours" value="10pm–7am" onClick={() => {}} />
            <ListRow icon={<ShieldCheck />} iconTone="honey" title="Privacy & consent" onClick={() => {}} />
          </GroupedList>
          <div className="px-4">
            <SkeletonCard />
          </div>
        </div>
      </div>
      <TabBar
        position="absolute"
        activeHref="/mom"
        items={[
          { href: "/mom", label: "Today", icon: <Home /> },
          { href: "/mom/journal", label: "Journal", icon: <CalendarHeart /> },
          { href: "/mom/support", label: "Support", icon: <HeartHandshake />, badge: true },
          { href: "/mom/you", label: "You", icon: <User /> },
        ]}
      />
    </PhoneFrame>
  );
}

function ClinicPhoneDemo() {
  return (
    <PhoneFrame theme="clinic" label="PhoneFrame · clinic theme" scale={0.82}>
      <div className="px-5 pt-4">
        <p className="text-footnote font-medium uppercase tracking-[0.1em] text-ink-subtle">On call</p>
        <h3 className="mt-1 text-title-1 font-semibold">Today</h3>
        <div className="mt-4 flex items-center gap-2 rounded-md bg-surface px-3 py-2.5 text-subhead text-ink-subtle ring-1 ring-border">
          <Search className="size-4" /> Search mothers…
        </div>
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg bg-surface ring-1 ring-border">
          {[
            { n: "Mother · 6 weeks", w: "Sleep below usual 5 days", t: "elevated" as const, l: "Elevated" },
            { n: "Mother · 2 weeks", w: "Asked for a call", t: "urgent" as const, l: "Contact today" },
            { n: "Mother · 3 weeks", w: "Score rising", t: "watch" as const, l: "Watch" },
            { n: "Mother · 9 weeks", w: "Matches baseline", t: "low" as const, l: "Steady" },
          ].map((r) => (
            <li key={r.n} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-subhead font-medium">{r.n}</span>
                <span className="block truncate text-footnote text-ink-muted">{r.w}</span>
              </span>
              <TierChip tier={r.t} label={r.l} size="sm" />
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-lg bg-surface p-4 ring-1 ring-border">
          <SkeletonListRow />
          <SkeletonListRow />
        </div>
      </div>
    </PhoneFrame>
  );
}

/* ------------------------------------------------------------------ page */

export function DesignGallery() {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-4 px-5">
          <span className="flex items-center gap-3">
            <Logo className="text-[1.4rem]" />
            <span className="hidden text-footnote text-ink-muted sm:inline">Design system · v0.1</span>
          </span>
          <LocaleSwitcher />
        </div>
      </header>
      <div className="mx-auto max-w-[1500px] px-5 py-12">
        <Reveal>
          <p className="text-footnote font-semibold uppercase tracking-[0.14em] text-accent">Component gallery</p>
          <h1 className="mt-3 max-w-[18ch] font-display text-display-lg">
            One system, <em className="text-accent">two temperaments.</em>
          </h1>
          <p className="mt-5 max-w-2xl text-body text-ink-muted">
            Every component below renders in both themes. Wrap routes in{" "}
            <code className="rounded bg-surface-sunken px-1.5 py-0.5 font-mono text-footnote">
              {'<ThemeScope theme="mother" | "clinic">'}
            </code>
            . Import from <code className="font-mono text-footnote">@/components/*</code>. Specs in{" "}
            <code className="font-mono text-footnote">docs/design/00-system.md</code>.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {["color", "type", "buttons", "chips", "cards", "controls", "consent", "overlays", "loading", "orb"].map((s) => (
              <a
                key={s}
                href={`#mother-${s}`}
                className="inline-flex min-h-11 items-center rounded-pill bg-surface px-4 text-subhead text-ink-muted ring-1 ring-border hover:text-ink"
              >
                {s}
              </a>
            ))}
            <a
              href="#ios"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-ink px-4 text-subhead text-ink-inverse"
            >
              <Sparkles className="size-4" /> iOS shell
            </a>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 xl:grid-cols-2">
          <Showcase theme="mother" />
          <Showcase theme="clinic" />
        </div>

        <section id="ios" className="mt-16 scroll-mt-24">
          <h2 className="font-display text-display-lg">iOS shell</h2>
          <p className="mt-3 max-w-2xl text-body text-ink-muted">
            Scroll inside the phone: the large title collapses into a frosted nav bar. Tab bar uses
            <code className="mx-1 font-mono text-footnote">position=&quot;absolute&quot;</code> inside PhoneFrame, fixed in real routes.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-10">
            <MotherPhoneDemo />
            <ClinicPhoneDemo />
          </div>
        </section>
      </div>
    </div>
  );
}
