import { useEffect, useRef } from 'react';
import { CREATOR_LINKS, LINKS, url } from '../config.js';
import { COMMUNITY, CREATOR, INTRO, THANKS } from '../content/home.js';
import { clamp01, onScroll } from '../lib/scroll.js';
import BungaloLogo from '../components/BungaloLogo.jsx';
import Chapters from '../components/Chapters.jsx';
import Emblem from '../components/Emblem.jsx';
import Footer from '../components/Footer.jsx';
import Hero, { LOGO_RUN, logoFlies } from '../components/Hero.jsx';
import Icon from '../components/Icons.jsx';
import Nav from '../components/Nav.jsx';
import Requirements from '../components/Requirements.jsx';
import Reveal, { Count, Rise } from '../components/Reveal.jsx';

/** Sets --drift (-0.5 … 0.5) on an element as it crosses the viewport, for parallax. */
// Desktop: the bar stays clear until the hero's wordmark has flown into it.
const navSolidAt = (vh) => (logoFlies() ? vh * LOGO_RUN : 40);

function useDrift() {
  const ref = useRef(null);
  useEffect(
    () =>
      onScroll((y, vh) => {
        const el = ref.current;
        if (!el) return;
        const top = el.getBoundingClientRect().top + y;
        const p = clamp01((y + vh - top) / (el.offsetHeight + vh));
        el.style.setProperty('--drift', (p - 0.5).toFixed(4));
      }),
    []
  );
  return ref;
}

function Intro() {
  const media = useDrift();
  return (
    <section className="intro" id="about">
      <div className="intro__bg">
        <img
          ref={media}
          className="intro__img"
          src={url(INTRO.image)}
          alt={INTRO.imageAlt}
          width="1100"
          height="1218"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="wrap intro__grid">
        <div className="intro__text">
          <Reveal kind="fade" className="kicker">
            {INTRO.kicker}
          </Reveal>
          <Rise text={INTRO.title} className="section-title" />
          <Reveal as="p" className="lead" delay={80}>
            {INTRO.lead}
          </Reveal>
          <ul className="pillars">
            {INTRO.pillars.map((p, i) => (
              <Reveal as="li" delay={240 + i * 90} key={p.title}>
                <Icon name={p.icon} size={22} />
                <div>
                  <b>{p.title}</b>
                  <span>{p.text}</span>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>

      <ul className="wrap stats">
        {INTRO.stats.map((s, i) => (
          <Reveal as="li" delay={i * 90} key={s.label}>
            <b>{s.text ?? <Count to={s.value} suffix={s.suffix} />}</b>
            <span>{s.label}</span>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/** Spins the ring slowly with scroll and tilts the portrait toward the pointer. */
function usePortraitMotion() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const off = onScroll((y, vh) => {
      const top = el.getBoundingClientRect().top + y;
      const p = clamp01((y + vh - top) / (el.offsetHeight + vh));
      el.style.setProperty('--spin', `${((p - 0.5) * 50).toFixed(2)}deg`);
    });
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return off;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--tx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      el.style.setProperty('--ty', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    };
    const leave = () => {
      el.style.setProperty('--tx', 0);
      el.style.setProperty('--ty', 0);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      off();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);
  return ref;
}

function Creator() {
  const portrait = usePortraitMotion();
  return (
    <section className="creator" id="creator" aria-labelledby="creator-title">
      <div className="wrap creator__grid">
        <div ref={portrait} className="creator__stage">
          <Reveal kind="wipe" className="creator__portrait">
            <div className="creator__tilt">
              <Emblem core={false} className="creator__ring" />
              <div className="diamond">
                <img src={url(CREATOR.image)} alt={CREATOR.imageAlt} width="460" height="460" loading="lazy" />
              </div>
            </div>
          </Reveal>
        </div>
        <div>
          <Reveal kind="fade" className="kicker">
            {CREATOR.kicker}
          </Reveal>
          <figure className="creator__quote">
            <blockquote>
              <Rise as="p" text={CREATOR.quote} className="section-title" />
            </blockquote>
            <Reveal as="figcaption" delay={120}>
              <span aria-hidden="true">— </span>
              <cite id="creator-title">{CREATOR.name}</cite>, {CREATOR.title}
            </Reveal>
          </figure>
          {CREATOR.body.map((text, i) => (
            <Reveal as="p" delay={180 + i * 80} key={i}>
              {text}
            </Reveal>
          ))}
          <Reveal kind="fade" delay={340} className="creator__links">
            {CREATOR_LINKS.map((link) => (
              <a className="btn btn--small" href={link.href} target="_blank" rel="noreferrer" key={link.label}>
                <Icon name={link.icon} size={16} />
                <span>{link.label}</span>
              </a>
            ))}
          </Reveal>
        </div>
      </div>
      <div className="wrap team">
        <Reveal kind="fade" as="h3" className="kicker team__title">
          {CREATOR.teamTitle}
        </Reveal>
        <ul className="team__list">
          {CREATOR.team.map((person, i) => (
            <Reveal as="li" delay={i * 90} className="team__person" key={person.name}>
              <div className="team__head">
                <div className="team__avatar">
                  <img src={url(person.image)} alt="" width="96" height="96" loading="lazy" />
                </div>
                <div>
                  <p className="team__name">{person.name}</p>
                  <p className="team__role">{person.role}</p>
                </div>
              </div>
              <p className="team__blurb">{person.blurb}</p>
              <div className="team__links">
                {person.links.map((link) => (
                  <a href={link.href} target="_blank" rel="noreferrer" key={link.label}>
                    <Icon name={link.icon} size={16} />
                    <span>{link.label}</span>
                  </a>
                ))}
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * The gate "opens" as the section scrolls in: the picture zooms out and a dark veil lifts, then
 * a warm glow takes over. Browsers with CSS scroll-driven animations do this in home.css, in step
 * with the scroll itself; this script is the fallback and writes transforms and opacity straight
 * onto the layers.
 */
function useGate() {
  const section = useRef(null);
  const bg = useRef(null);
  const veil = useRef(null);
  const glow = useRef(null);
  useEffect(() => {
    if (window.CSS?.supports?.('animation-timeline: view()')) return undefined;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return onScroll((y, vh) => {
      const el = section.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) return;
      const drift = clamp01((vh - r.top) / (r.height + vh)) - 0.5;
      const shut = still ? 0 : clamp01(-drift * 2);
      bg.current.style.transform = `translate3d(0, ${(drift * -14).toFixed(2)}%, 0) scale(${(1 + shut * 0.25).toFixed(4)})`;
      veil.current.style.opacity = shut.toFixed(3);
      glow.current.style.opacity = (1 - shut).toFixed(3);
    });
  }, []);
  return { section, bg, veil, glow };
}

function Community() {
  const { section, bg, veil, glow } = useGate();
  return (
    <section className="community" id="community" ref={section} aria-labelledby="community-title">
      <div ref={bg} className="community__bg" style={{ backgroundImage: `url(${url(COMMUNITY.background)})` }} />
      <div ref={glow} className="community__glow">
        <i />
      </div>
      <div ref={veil} className="community__veil" />
      <div className="wrap community__inner">
        <Reveal kind="wipe" className="community__logo">
          <BungaloLogo src={url(COMMUNITY.image)} alt={COMMUNITY.name} />
        </Reveal>
        <Reveal kind="fade" className="kicker">
          {COMMUNITY.kicker}
        </Reveal>
        <Rise text={COMMUNITY.title} className="section-title" id="community-title" />
        <Reveal as="p" className="community__intro" delay={100}>
          {COMMUNITY.intro}
        </Reveal>
        <ul className="community__points">
          {COMMUNITY.points.map((text, i) => (
            <Reveal as="li" delay={180 + i * 80} key={text}>
              {text}
            </Reveal>
          ))}
        </ul>
        <Reveal delay={420} className="community__actions">
          <a className="btn btn--solid" href={LINKS.discord} target="_blank" rel="noreferrer">
            <span>{COMMUNITY.cta}</span>
            <Icon name="out" size={16} />
          </a>
          <a className="btn" href={LINKS.bungalo} target="_blank" rel="noreferrer">
            <span>{COMMUNITY.site}</span>
            <Icon name="out" size={16} />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function Thanks() {
  const row = THANKS.map(([who, why]) => (
    <li key={who}>
      <i />
      <b>{who}</b>
      <span>{why}</span>
    </li>
  ));
  return (
    <section className="thanks" aria-label="Credits and thanks">
      <p className="kicker">Credits and thanks</p>
      <div className="thanks__track">
        <ul>{row}</ul>
        <ul aria-hidden="true">{row}</ul>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Nav solidAt={navSolidAt} />
      <Hero />
      <main>
        {/* held in place behind the hero until it has opened onto it (home.css) */}
        <div className="intro-hold">
          <Intro />
        </div>
        <Chapters />
        <Requirements />
        <Creator />
        <Community />
        <Thanks />
      </main>
      <Footer />
    </>
  );
}
