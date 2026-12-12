import { useEffect, useRef, useState } from 'react';
import { url } from '../config.js';
import { CHAPTERS } from '../content/home.js';
import { clamp01, onScroll } from '../lib/scroll.js';
import Reveal, { Rise } from './Reveal.jsx';

const pad = (n) => String(n + 1).padStart(2, '0');

/**
 * The four feature chapters. The picture is the section's pinned, full-width background and wipes
 * to the next one (a diamond opening from the middle) as each chapter's text scrolls past. The
 * text sits in the page's normal column, over a scrim that keeps it readable.
 */
export default function Chapters() {
  const root = useRef(null);
  const blocks = useRef([]);
  const [active, setActive] = useState(0);
  const [prev, setPrev] = useState(0);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const i = Number(entry.target.dataset.i);
          setActive((cur) => {
            if (cur !== i) setPrev(cur);
            return i;
          });
        });
      },
      { rootMargin: '-45% 0px -45% 0px' }
    );
    blocks.current.forEach((el) => el && io.observe(el));

    const off = onScroll((y, vh) => {
      const el = root.current;
      const p = clamp01((y + vh - el.offsetTop) / (el.offsetHeight + vh));
      el.style.setProperty('--drift', (p - 0.5).toFixed(4));
    });
    return () => {
      io.disconnect();
      off();
    };
  }, []);

  return (
    <section className="chapters" ref={root} id="features">
      <div className="chapters__media" aria-hidden="true">
        <div className="chapters__frame">
          {CHAPTERS.map((c, i) => (
            <div
              key={c.id}
              className={`chapters__img ${i === active ? 'is-active' : ''} ${i === prev ? 'is-prev' : ''}`}
              style={{ backgroundImage: `url(${url(c.image)})` }}
            />
          ))}
        </div>
        <div className="chapters__scrim" />
        <div className="wrap chapters__meta">
          <div className="chapters__count">
            <span key={active}>{pad(active)}</span>
            <i />
            <span>{pad(CHAPTERS.length - 1)}</span>
          </div>
        </div>
      </div>

      <div className="wrap chapters__text">
        {CHAPTERS.map((c, i) => (
          <article
            className={`chapter ${i === active ? 'is-active' : ''}`}
            key={c.id}
            id={c.id}
            data-i={i}
            ref={(el) => (blocks.current[i] = el)}
          >
            <Reveal kind="fade" className="kicker">
              <span className="kicker__n">{pad(i)}</span>
              {c.kicker}
            </Reveal>
            <Rise text={c.title} className="chapter__title" />
            <Reveal as="p" className="chapter__lead" delay={120}>
              {c.lead}
            </Reveal>
            <ul className="chapter__points">
              {c.points.map(([label, text], k) => (
                <Reveal as="li" delay={180 + k * 70} key={label}>
                  <b>{label}</b>
                  <span>{text}</span>
                </Reveal>
              ))}
            </ul>
            <Reveal as="ul" kind="fade" delay={260} className="tags">
              {c.tags.map((tag, k) => (
                <li key={tag} style={{ '--i': k }}>
                  {tag}
                </li>
              ))}
            </Reveal>
          </article>
        ))}
      </div>
    </section>
  );
}
