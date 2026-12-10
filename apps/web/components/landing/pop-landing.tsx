import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { landingStats } from "./stats";
import Image from "next/image";
import { HELPLINES } from "../crisis/helplines";
import { LocaleSwitcher } from "../i18n/locale-switcher";
import { PopMotion, PopAction, PopPressure, Heartbeat } from "./pop-motion";
import { PopCount, PopReveal, PopProduct, PopSpotlight, PopPreview } from "./pop-previews";
import personas from "@/data/demo/personas.json";
import { ScoreResponse } from "@mindmom/shared";
import "./pop.css";

export async function PopLanding() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("cine")]);
  const headline = locale === "en" ? ["Every mother", "deserves to be"] : [t("hero.titleLead")];
  const demo = locale === "en" ? "Try the demo" : t("hero.demo");
  const steps = t.raw("how.steps") as Array<{ t: string; b: string }>;
  const roles = t.raw("roles.cards") as Array<{ t: string; b: string }>;
  const promises = t.raw("privacy.points") as string[];
  const meera = personas.personas.meera;
  const early = meera.days.find(day => day.day === meera.summary.firstElevatedDay);
  const score = ScoreResponse.safeParse(early?.score);
  const checkIns = meera.days.slice(0, meera.summary.firstElevatedDay).flatMap(({ date, checkIn }) => checkIn ? [{
    at: date, mood: checkIn.mood ?? null, sleep: checkIn.sleep ?? null, energy: checkIn.energy ?? null,
    mode: "text", prosody: null, wearable: null,
  }] : []);
  return (
    <div className="pop" data-pop>
      <a className="pop-skip" href="#main-content">{t("nav.skip")}</a>
      <header className="pop-nav">
        <Link href="/" className="pop-brand"><span aria-hidden>✳</span> MindMom</Link>
        <nav aria-label="Sections"><a href="#why">{t("nav.why")}</a><a href="#how">{t("nav.how")}</a></nav>
        <Link href="/signin" className="pop-pill pop-signin">{locale === "en" ? "Sign in" : t("nav.start")} <span aria-hidden>↗</span></Link>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="pop-field pop-hero" id="hero" data-field="#ff4d2e">
          <div className="pop-wrap pop-hero-inner">
            <p className="pop-kicker">{t("hero.label")}</p>
            <h1 className="pop-headline">
              {headline.map((line, index) => locale === "en" && index === 0
                ? <PopPressure key={line} text={line} />
                : <span key={line} data-pop-line>{line}{" "}</span>)}
              <em data-pop-line>{t("hero.titleEm")}.</em>
            </h1>
            <Heartbeat />
            <span aria-hidden className="pop-sticker pop-sticker-one">✦ Works offline</span>
            <span aria-hidden className="pop-sticker pop-sticker-two">EN · हिन्दी · ಕನ್ನಡ</span>
            <div className="pop-hero-bottom">
              <p>{t("hero.body")}</p>
              <div className="pop-actions">
                <PopAction href="/demo">{demo}</PopAction>
                <a href="#roles" className="pop-team">{locale === "en" ? "For care teams" : t("roles.titleEm")} <span aria-hidden>↘</span></a>
              </div>
            </div>
          </div>
          <div className="pop-marquee" aria-hidden>
            <div>{Array.from({ length: 4 }, (_, i) => <span key={i}>Listen closely <b>✳</b> Show up early <b>✳</b> Screening & support <b>✳</b> </span>)}</div>
          </div>
        </section>
        <section className="pop-field pop-stats" id="why" data-field="#3d3bf3">
          <div className="pop-wrap">
            <p className="pop-kicker">{t("why.label").split(" · ").at(-1)}</p>
            <h2 className="pop-title">{locale === "en" ? <>Care can’t <em>wait.</em></> : <>{t("why.titleLead")} <em>{t("why.titleEm")}</em></>}</h2>
            <div className="pop-stat-grid">
              {[landingStats[0]!, landingStats[2]!].map(stat => (
                <figure key={stat.value}>
                  <PopCount value={stat.value} decimals={stat.decimals ?? 0} />
                  <blockquote>{stat.label}</blockquote>
                  <figcaption><a href={stat.source.url} target="_blank" rel="noreferrer">{stat.source.title} · {stat.source.year} <span aria-hidden>↗</span></a>{stat.footnote && <small>{stat.footnote}</small>}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
        <section className="pop-field pop-manifesto" id="manifesto" data-field="#fff8ee">
          <div className="pop-wrap pop-manifesto-grid">
            <div>
              {locale === "en" ? <PopReveal /> : <h2 className="pop-title">{t("meet.titleLead")} <em>{t("meet.titleEm")}.</em></h2>}
              <p>{t("why.body")}</p>
            </div>
            <figure className="pop-photo">
              <picture>
                <source media="(min-width: 760px)" srcSet="/images/mother-shoulder-1280.avif" type="image/avif" />
                <Image src="/images/mother-shoulder-768.webp" width={768} height={640} unoptimized alt="A mother smiling and holding her baby against her shoulder" />
              </picture>
              <figcaption>Rohit Dey / Unsplash</figcaption>
              <span aria-hidden>✳</span>
            </figure>
          </div>
        </section>
        <section className="pop-field pop-how" id="how" data-field="#ffd23f">
          <div className="pop-wrap pop-how-heading">
            <p className="pop-kicker">{t("nav.how")}</p>
            <h2 className="pop-title">{locale === "en" ? <>Small moments.<br />Real <em>support.</em></> : <>{t("how.titleLead")} <em>{t("how.titleEm")}.</em></>}</h2>
          </div>
          <div className="pop-how-window" data-pop-window>
            <ol className="pop-how-track" data-pop-track>
              {steps.map((step, index) => <li className="pop-step" key={step.t}>
                <div><p className="pop-step-index" aria-hidden>{String(index + 1).padStart(2, "0")} ↘</p><h3>{step.t}</h3><p>{step.b}</p></div>
                <PopPreview step={index} checkIns={index === 1 ? checkIns : []} explanations={index === 2 && score.success ? score.data.explanations : []} />
              </li>)}
            </ol>
          </div>
        </section>
        <section className="pop-field pop-product" id="product" data-field="#0f0e17">
          <div className="pop-wrap pop-product-grid">
            <div><p className="pop-kicker">Inside MindMom</p>
              <h2 className="pop-title">Meet the <em>app.</em></h2>
              <p>{t("meet.body")}</p>
              <Link href="/signin" className="pop-pill">Explore demo access <span aria-hidden>↗</span></Link>
            </div>
            <PopProduct />
          </div>
        </section>
        <section className="pop-field pop-safety" id="privacy" data-field="#36e2b4">
          <div className="pop-wrap">
            <p className="pop-kicker">{t("nav.privacy")} &amp; safety</p>
            <h2 className="pop-title">{t("privacy.titleLead")} <em>{t("privacy.titleEm")}.</em></h2>
            <ul className="pop-promises">{[promises[0], promises[2], locale === "en" ? "Urgent help works independently of the model." : promises[1]].map((promise, i) =>
              <li key={promise}><span aria-hidden>{["◉", "✳", "↗"][i]}</span>{promise}</li>
            )}</ul>
            <HelpLinks label={t("footer.help")} />
          </div>
        </section>
        <section className="pop-field pop-roles" id="roles" data-field="#ff8fc7">
          <div className="pop-wrap">
            <h2 className="pop-title">{t("roles.titleLead")} <em>{t("roles.titleEm")}.</em></h2>
            <div className="pop-bento">{roles.map((role, index) => <PopSpotlight key={role.t} index={index}><span aria-hidden>{["✿", "✦", "➜", "♡", "▦"][index]}</span><h3>{role.t}</h3><p>{role.b}</p></PopSpotlight>)}</div>
          </div>
        </section>
        <section className="pop-field pop-end" id="start" data-field="#ff4d2e">
          <div className="pop-wrap">
            <h2 className="pop-title">{t("start.titleLead")} <em>{t("start.titleEm")}.</em></h2>
            <PopAction href="/demo">{demo}</PopAction>
          </div>
        </section>
      </main>
      <footer className="pop-footer">
        <div className="pop-wrap">
          <div className="pop-footer-grid">
            <div><p>{t("footer.disclaimer")}</p><p className="pop-kicker">{t("footer.built")}</p></div>
            <HelpLinks label={t("footer.help")} />
            <div><LocaleSwitcher /><p className="pop-credit">Photo: Rohit Dey / <a href="https://unsplash.com/" rel="noreferrer" target="_blank">Unsplash</a></p></div>
          </div>
          <div aria-hidden className="pop-wordmark">MindMom<span>✳</span></div>
        </div>
      </footer>
      <PopMotion />
    </div>
  );
}

function HelpLinks({ label }: { label: string }) {
  return <div className="pop-help">
    <p>{label}</p>
    <div>
      <a href={`tel:${HELPLINES.teleManas.tel}`}>Tele-MANAS {HELPLINES.teleManas.display}</a>
      <a href={`tel:${HELPLINES.emergency.tel}`}>{HELPLINES.emergency.display}</a>
    </div>
  </div>;
}
