"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { CheckIn, Explanation } from "../clinic/api";
import { RatingScale } from "../mom/rating-scale";
import { buildTimeline } from "../clinic/timeline";
import { usePopMotion } from "./pop-motion";

const CountUp = dynamic(() => import("./bits/CountUp"), { ssr: false });
const Reveal = dynamic(() => import("./bits/ScrollReveal"), { ssr: false });
const Stack = dynamic(() => import("./bits/Stack"), { ssr: false });
const Spotlight = dynamic(() => import("./bits/SpotlightCard"), { ssr: false });
const Trend = dynamic(() => import("../clinic/trend").then(module => module.TrendChart));
const WhyFlagged = dynamic(() => import("../clinic/insights").then(module => module.WhyFlagged));

export function PopCount({ value, decimals }: { value: number; decimals: number }) {
  const enabled = usePopMotion();
  return <p className="pop-number" aria-label={`${value}%`}>
    <span aria-hidden className="pop-stat-count">
      <span className="pop-count-base" data-count-static>{value}</span>
      {enabled && <span className="pop-count-motion"><CountUp to={value} from={value * .75} duration={1.1} decimals={decimals} /></span>}
    </span><span aria-hidden>%</span>
  </p>;
}

export function PopReveal() {
  const enabled = usePopMotion();
  const heading = <>Most of what matters happens between <em>visits.</em></>;
  return enabled
    ? <div className="pop-reveal"><h2 className="pop-title pop-reveal-base">{heading}</h2><Reveal containerClassName="pop-title pop-reveal-motion" baseOpacity={.94} baseRotation={0} enableBlur={false} effect="fade" mode="scrub">Most of what matters happens between visits.</Reveal></div>
    : <h2 className="pop-title">{heading}</h2>;
}

export function PopPreview({ step, checkIns, explanations }: { step: number; checkIns: CheckIn[]; explanations: Explanation[] }) {
  const t = useTranslations("tender");
  const [rating, setRating] = useState<number>();
  const model = step === 1 ? buildTimeline({ checkIns, epds: [], scores: [], alerts: [], drift: undefined }) : null;
  return <div className="pop-mini" data-theme="mother">
    <p className="pop-mini-caption">{t((["checkIn", "baseline", "flag"] as const)[step]!)}</p>
    {step === 0 && <RatingScale label={t("day")} words={[t("veryHard"), t("hard"), t("okay"), t("good"), t("veryGood")]} value={rating} onChange={setRating} name="landing-mood" />}
    {model && <Trend model={model} height={145} initialSignal="mood" />}
    {step === 2 && <WhyFlagged explanations={explanations.slice(0, 3)} triggerLines={[]} />}
    {step > 0 && <p className="pop-mini-note">{t("synthetic")}</p>}
  </div>;
}

const screens = [
  { file: "check-in", label: "motherScreen", caption: "motherCaption", width: 390, height: 844 },
  { file: "companion", label: "companionScreen", caption: "companionCaption", width: 390, height: 844 },
  { file: "clinic", label: "clinicScreen", caption: "clinicCaption", width: 828, height: 293 },
];

function Screen({ index }: { index: number }) {
  const t = useTranslations("tender");
  const screen = screens[index]!;
  return <div className="pop-device"><Image src={`/images/pop-${screen.file}.webp`} alt={t(screen.label)} width={screen.width} height={screen.height} draggable={false} /></div>;
}

export function PopProduct() {
  const t = useTranslations("tender");
  const [active, setActive] = useState(0);
  const [deckStart, setDeckStart] = useState(0);
  const enabled = usePopMotion();
  const [near, setNear] = useState(false);
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!node) return;
    const observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "200px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return <div ref={setNode} className="pop-stack">
    <div className="pop-stack-stage">
      <Screen index={active} />
      {enabled && near && <div className="pop-stack-enhanced"><Stack key={deckStart} cards={screens.map((screen, i) => <Screen key={screen.file} index={(i + deckStart) % screens.length} />)} onChange={index => setActive((index + deckStart) % screens.length)} layout="deck" visible={3} spread={.55} tilt={3} speed={.65} sendToBackOnClick={false} /></div>}
    </div>
    <div className="pop-stack-controls" role="group" aria-label={t("gallery")}>
      {screens.map((screen, index) => <button type="button" key={screen.file} aria-pressed={active === index} onClick={() => { setDeckStart(index); setActive(index); }}>{t(screen.label)}</button>)}
    </div>
    <p aria-live="polite">{t(screens[active]!.caption)}</p>
    {active === 2 && <p className="pop-preview-disclaimer">{t("synthetic")}</p>}
  </div>;
}

export function PopSpotlight({ children, index }: { children: ReactNode; index: number }) {
  const enabled = usePopMotion();
  const surface = ["#d7a99f", "#6e2a27", "#87977a", "#f4eee6", "#302522"][index];
  const style = { "--spotlight-card-surface": surface, "--spotlight-card-shadow": "none" } as CSSProperties;
  return <article className={`pop-role pop-role-${index}`} style={style}>
    <div className="pop-role-static">{children}</div>
    {enabled && <div aria-hidden className="pop-role-glow"><Spotlight theme="light" spotlightColor="#ffffff" intensity={.08} grain={0} spotlightSize={290} style={style}><div /></Spotlight></div>}
  </article>;
}
