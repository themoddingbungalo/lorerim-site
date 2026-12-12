import { useEffect, useRef, useState } from 'react';
import { LINKS, url } from '../config.js';
import { HERO } from '../content/home.js';
import { clamp01, onScroll, reducedMotion } from '../lib/scroll.js';
import Emblem from './Emblem.jsx';
import Icon, { Key } from './Icons.jsx';

// Desktop: as the page scrolls through its first LOGO_RUN screen-heights, the hero's wordmark flies
// into the nav and docks there; the nav's own copy stays hidden until then (only one is ever shown).
export const LOGO_RUN = 0.35;
export const logoFlies = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 821px)').matches;

export default function Hero() {
  const root = useRef(null);
  const canvas = useRef(null);
  const slot = useRef(null);
  const title = useRef(null);
  const [live, setLive] = useState(false); // the WebGL mark has taken over from the SVG

  useEffect(() => {
    const el = root.current;
    const still = reducedMotion();
    let scene = null;
    let dead = false;

    // Where the title rests and where the nav's wordmark sits, measured without the flight applied.
    const html = document.documentElement;
    const h1 = title.current;
    let from = null;
    let to = null;
    const measure = () => {
      const target = document.querySelector('.nav__wordmark');
      if (!target) return;
      const keep = h1.style.transform;
      h1.style.transform = 'none';
      from = h1.getBoundingClientRect();
      to = target.getBoundingClientRect();
      h1.style.transform = keep;
    };
    let lastW = 0;
    let lastH = 0;

    const off = onScroll((y, vh) => {
      const run = el.offsetHeight - vh;
      const p = run > 0 ? clamp01((y - el.offsetTop) / run) : 0;
      el.style.setProperty('--p', p.toFixed(4));
      scene?.setProgress(p);

      if (!logoFlies()) {
        h1.style.transform = '';
        el.style.setProperty('--logo', '0');
        html.classList.remove('logo-docked');
        return;
      }
      if (!from || window.innerWidth !== lastW || vh !== lastH) {
        lastW = window.innerWidth;
        lastH = vh;
        measure();
      }
      if (!from || !to?.width) return;
      const t = still ? (y > vh * LOGO_RUN ? 1 : 0) : clamp01(y / (vh * LOGO_RUN));
      const k = t * t * (3 - 2 * t);
      const s = 1 + (to.width / from.width - 1) * k;
      h1.style.transform = `translate(${(to.left - from.left) * k}px, ${(to.top - from.top) * k}px) scale(${s})`;
      el.style.setProperty('--logo', k.toFixed(4));
      html.classList.toggle('logo-docked', t >= 1);
    });
    // The wordmark image decides the title's height: measure again once it has loaded.
    const img = h1.querySelector('img');
    const remeasure = () => {
      from = null;
      window.dispatchEvent(new Event('resize'));
    };
    img.addEventListener('load', remeasure);
    document.fonts?.ready.then(remeasure);

    const io = new IntersectionObserver(([entry]) => scene?.setVisible(entry.isIntersecting));
    io.observe(el);

    if (!still) {
      import('./heroScene.js')
        .then(({ createHeroScene }) => {
          if (dead) return;
          scene = createHeroScene(canvas.current, slot.current);
          setLive(true);
        })
        .catch(() => {}); // no WebGL: the SVG mark stays
    }

    return () => {
      dead = true;
      off();
      img.removeEventListener('load', remeasure);
      html.classList.remove('logo-docked');
      io.disconnect();
      scene?.dispose();
    };
  }, []);

  return (
    <header className={`hero ${live ? 'hero--live' : ''}`} ref={root}>
      <div className="hero__pin">
        <div className="hero__bg" style={{ backgroundImage: `url(${url('img/hero.webp')})` }} />
        <div className="hero__veil" />
        <canvas className="hero__canvas" ref={canvas} aria-hidden="true" />

        <div className="hero__content">
          <div className="hero__slot" ref={slot}>
            <Emblem core={false} className="hero__emblem" />
          </div>
          <h1 className="hero__title" ref={title}>
            <img src={url('img/wordmark.webp')} alt="LoreRim" width="1708" height="469" />
          </h1>
          <p className="hero__kicker">{HERO.kicker}</p>
          <p className="hero__tagline">{HERO.tagline}</p>
          <div className="hero__actions">
            <a className="btn btn--solid" href={LINKS.readme}>
              <span>Install LoreRim</span>
              <Icon name="arrow" />
            </a>
            <a className="btn" href={LINKS.discord} target="_blank" rel="noreferrer">
              <span>Join the Discord</span>
              <Icon name="out" size={16} />
            </a>
          </div>
        </div>

        <a className="hero__hint" href="#about">
          <Key>
            <Icon name="down" size={14} />
          </Key>
          <span>Scroll</span>
        </a>
      </div>
    </header>
  );
}
