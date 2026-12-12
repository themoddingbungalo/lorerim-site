import { useEffect, useRef, useState } from 'react';
import { LINKS, url } from '../config.js';
import { HERO } from '../content/home.js';
import { clamp01, onScroll, reducedMotion } from '../lib/scroll.js';
import Emblem from './Emblem.jsx';
import Icon, { Key } from './Icons.jsx';

export default function Hero() {
  const root = useRef(null);
  const canvas = useRef(null);
  const slot = useRef(null);
  const [live, setLive] = useState(false); // the WebGL mark has taken over from the SVG

  useEffect(() => {
    const el = root.current;
    const still = reducedMotion();
    let scene = null;
    let dead = false;

    const off = onScroll((y, vh) => {
      const run = el.offsetHeight - vh;
      const p = run > 0 ? clamp01((y - el.offsetTop) / run) : 0;
      el.style.setProperty('--p', p.toFixed(4));
      scene?.setProgress(p);
    });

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
          <h1 className="hero__title">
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
