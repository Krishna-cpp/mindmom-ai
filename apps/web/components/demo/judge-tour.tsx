"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CircleAlert, ClipboardList, HeartHandshake, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhoneFrame } from "@/components/ios/phone-frame";
import { WhyFlagged } from "@/components/clinic/insights";
import { TrendChart } from "@/components/clinic/trend";
import { buildTimeline } from "@/components/clinic/timeline";
import { advanceTour, loadTour, TOUR_STEPS, type TourSnapshot, type TourStory } from "@/lib/demo/tour";
import { MotherPhone } from "./mother-phone";

const STORY = [
  { title: "Meera starts checking in", caption: "Short check-ins record how Meera feels and how she is sleeping between appointments.", disclosure: "The app saves real check-in records in Postgres. Meera and her check-ins are synthetic." },
  { title: "Her pattern changes", caption: "Meera’s recent check-ins can be compared with her own earlier responses. These changes help the model notice a gradual decline.", disclosure: "The graph uses stored synthetic check-ins. Personal-baseline features were calculated by the real model pipeline." },
  { title: "The model flags Meera early", caption: "", disclosure: "A saved model result from synthetic data raises a real alert through the escalation code. This is one fictional example." },
  { title: "The clinician sees why", caption: "The reviewer sees which changes contributed to this flag and decides what care to offer.", disclosure: "These explanations come from the stored model output. A clinician would interpret them alongside other context." },
  { title: "A clinician assigns a follow-up", caption: "The reviewer routes the follow-up to Meera’s assigned ASHA worker.", disclosure: "The normal assignment API creates a task and an audit entry. The reviewer and the outreach request are synthetic." },
  { title: "The ASHA completes the follow-up", caption: "The ASHA opens her own queue and records the outcome. The clinician can see the completed task.", disclosure: "The completion uses the ASHA role, assignment check, and audit log. The visit itself is simulated." },
  { title: "Lakshmi gets immediate help", caption: "Lakshmi’s answer to item 10 opens the help pathway. The connected clinic receives an urgent alert through the deterministic safety rule.", disclosure: "Lakshmi’s answer is synthetic. The safety rule and stored urgent alert are real. Offline help is available in the installed mother app once the screen has been cached." },
] as const;

export function JudgeTour() {
  const [story, setStory] = useState<TourStory>();
  const [snapshots, setSnapshots] = useState<TourSnapshot[]>([]);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const initial = useRef<Promise<{ story: TourStory; first: TourSnapshot }> | undefined>(undefined);
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  async function prepare() {
    const story = await loadTour();
    return { story, first: await advanceTour("checkins", story) };
  }

  function showStart(result: Awaited<ReturnType<typeof prepare>>) {
    setStory(result.story);
    setSnapshots([result.first]);
    setIndex(0);
  }

  useEffect(() => {
    let active = true;
    initial.current ??= prepare();
    void initial.current.then((result) => {
      if (!active) return;
      setStory(result.story);
      setSnapshots([result.first]);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setBusy(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    heading.current?.focus();
  }, [index]);

  async function go(next: number) {
    if (pending.current) return;
    setError(false);
    if (snapshots[next]) {
      setIndex(next);
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      if (!story) {
        showStart(await prepare());
        return;
      }
      const step = TOUR_STEPS[next];
      if (!step) return;
      const snapshot = await advanceTour(step, story, snapshots[next - 1]);
      setSnapshots((current) => [...current, snapshot]);
      setIndex(next);
    } catch (cause) {
      console.error("Judge tour step failed", cause);
      setError(true);
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }

  const current = STORY[index]!;
  const snapshot = snapshots[index];
  const step = TOUR_STEPS[index]!;
  const final = index === STORY.length - 1;
  const crisis = step === "crisis";
  const day = story ? crisis ? story.crisisDay : step === "checkins" ? story.checkInDay : step === "baseline" ? story.flagDay - 1 : story.flagDay : 0;
  const persona = story && (crisis ? story.lakshmi : story.meera);
  const caption = step === "flag" && story
    ? `The model flags Meera on day ${story.flagDay}. Her EPDS first reaches 13 on day ${story.epdsDay}, ${story.leadDays} days later.`
    : current.caption;
  const trend = step === "baseline" && snapshot
    ? buildTimeline({ ...snapshot.mother, drift: undefined })
    : null;

  return (
    <main data-theme="clinic" className="team-staff mx-auto max-w-[1300px] px-4 py-6 sm:px-8 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <Link className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent" href="/demo"><ArrowLeft aria-hidden size={16} /> Live demo</Link>
        <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">3-minute judge tour</p>
      </header>
      {!snapshot || !persona || !story ? (
        <div className="my-12 rounded-2xl border border-border bg-surface p-6">
          {busy && <p role="status">Loading Meera’s check-ins…</p>}
          {error && <><p role="alert">Couldn’t load the tour. Check that the demo stack is running.</p><Button className="mt-4" onClick={() => void go(0)}>Try again</Button></>}
        </div>
      ) : (
        <div className="mt-5 grid items-start gap-5 md:grid-cols-[auto_minmax(0,1fr)]">
          <div className="mx-auto hidden md:block">
            <PhoneFrame label={`${persona.name}’s phone`} scale={0.72}>
              <MotherPhone persona={persona} day={persona.days.find((entry) => entry.day === day) ?? null} crisis={crisis} />
            </PhoneFrame>
          </div>
          <div className="min-w-0 rounded-3xl border border-border bg-surface p-5 sm:p-8" aria-busy={busy}>
            <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Step {index + 1} of {STORY.length} · {persona.name} · Day {day}</p>
            <h1 ref={heading} tabIndex={-1} className="mt-3 font-italic text-5xl text-ink focus:outline-none sm:text-6xl" data-testid="tour-heading">{current.title}</h1>
            <p className="mt-3 max-w-prose text-lg text-ink-muted">{caption}</p>
            <div className="my-5 min-h-36 rounded-2xl border border-border bg-bg p-4">
              {step === "checkins" && <p className="flex gap-3"><ClipboardList aria-hidden className="size-5 shrink-0 text-accent" /> Check-ins saved at this point in the replay · {snapshot.mother.checkIns.length}</p>}
              {trend && <TrendChart model={trend} initialSignal="mood" height={185} />}
              {step === "flag" && <p className="flex gap-3"><CircleAlert aria-hidden className="size-5 shrink-0 text-accent" /> Elevated alert saved for clinician review.</p>}
              {step === "reasons" && <WhyFlagged explanations={snapshot.mother.scores.at(-1)?.explanations ?? []} triggerLines={[]} />}
              {snapshot.task && <div className="space-y-2" data-testid="tour-task">
                <p className="flex gap-3 font-semibold"><Check aria-hidden className="size-5 shrink-0 text-accent" /> {snapshot.task.status === "done" ? "Completed" : "Assigned"} · {snapshot.task.assignedTo}</p>
                <p>{snapshot.task.status === "done" ? snapshot.task.completionNote : snapshot.task.note}</p>
              </div>}
              {crisis && (
                <div className="space-y-3">
                  <p className="flex gap-3 font-semibold"><ShieldCheck aria-hidden className="size-5 shrink-0 text-tier-urgent" /> Urgent alert saved for human review.</p>
                  <a href="/crisis" className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline"><HeartHandshake aria-hidden size={18} /> Open the help screen</a>
                </div>
              )}
              {(step === "baseline" || step === "flag" || step === "reasons") && <p className="mt-3 text-sm text-ink-muted">Synthetic data · not clinically validated</p>}
            </div>
            <p className="rounded-xl bg-surface-sunken p-4 text-sm text-ink-muted"><strong className="block text-ink">What’s real vs simulated</strong>{current.disclosure}</p>
            {error && <p role="alert" className="mt-3 text-sm text-destructive-soft-ink">The next step didn’t finish. Check the demo stack and try again.</p>}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button variant="outline" disabled={busy || index === 0} onClick={() => void go(index - 1)} leadingIcon={<ArrowLeft />}>Back</Button>
              {final ? <>
                <Button asChild><Link href="/demo">Return to live demo</Link></Button>
                <Button asChild variant="outline"><Link href="/evidence">See the evidence</Link></Button>
              </> : <Button disabled={busy} onClick={() => void go(index + 1)} trailingIcon={<ArrowRight />}>{error ? "Retry" : "Next"}</Button>}
              {busy && <p className="text-sm text-ink-muted" role="status">Running the next step…</p>}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
