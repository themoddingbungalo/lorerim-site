import { useEffect, useMemo, useRef, useState } from 'react';
import source from '../../content/readme.md?raw';
import { LINKS } from '../config.js';
import { clamp01, onScroll } from '../lib/scroll.js';
import Footer from '../components/Footer.jsx';
import Icon, { Key } from '../components/Icons.jsx';
import Md, { headings } from '../components/Md.jsx';
import Nav from '../components/Nav.jsx';

export default function Readme() {
  // The first "# " line is the page title, the paragraph under it the intro; the rest is the body.
  const { title, intro, body } = useMemo(() => {
    const m = source.match(/^#\s+(.+)\r?\n+([\s\S]*?)(?=^##\s)/m);
    return m
      ? { title: m[1].trim(), intro: m[2].trim(), body: source.slice(m.index + m[0].length) }
      : { title: 'ReadMe', intro: '', body: source };
  }, []);
  const toc = useMemo(() => headings(body), [body]);
  const [active, setActive] = useState(toc[0]?.id);
  const bar = useRef(null);

  useEffect(
    () =>
      onScroll((y, vh) => {
        const max = document.documentElement.scrollHeight - vh;
        if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? clamp01(y / max) : 0})`;
        // The last heading that has passed the top third of the screen is the one being read.
        let cur = toc[0]?.id;
        for (const h of toc) {
          const el = document.getElementById(h.id);
          if (el && el.getBoundingClientRect().top < vh * 0.3) cur = h.id;
        }
        setActive(cur);
      }),
    [toc]
  );

  return (
    <>
      <Nav current="ReadMe" />
      <div className="progress" ref={bar} />
      <header className="doc-head">
        <div className="wrap">
          <p className="kicker">Installation guide</p>
          <h1>{title}</h1>
          {intro && <p className="lead">{intro}</p>}
        </div>
      </header>

      <div className="wrap doc">
        <aside className="toc" aria-label="On this page">
          <p className="toc__title">
            <Icon name="menu" size={15} /> Contents
          </p>
          <ul>
            {toc.map((h) => (
              <li key={h.id} className={`toc__l${h.level} ${h.id === active ? 'is-active' : ''}`}>
                <a href={`#${h.id}`}>{h.text}</a>
              </li>
            ))}
          </ul>
        </aside>

        <main className="doc__body">
          <Md>{body}</Md>
          <div className="hints">
            <a href={LINKS.faq} target="_blank" rel="noreferrer">
              <Key>F</Key> FAQs
            </a>
            <a href={LINKS.discord} target="_blank" rel="noreferrer">
              <Key>D</Key> Get support on Discord
            </a>
            <a href={LINKS.home}>
              <Key>Esc</Key> Back to home
            </a>
          </div>
        </main>
      </div>
      <Footer />
    </>
  );
}
