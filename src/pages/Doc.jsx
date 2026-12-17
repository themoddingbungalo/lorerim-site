import { useEffect, useMemo, useRef, useState } from 'react';
import { LINKS, url } from '../config.js';
import { clamp01, onScroll } from '../lib/scroll.js';
import Footer from '../components/Footer.jsx';
import Icon, { Key } from '../components/Icons.jsx';
import Md, { headings } from '../components/Md.jsx';
import Nav from '../components/Nav.jsx';

/**
 * A page rendered from one markdown file: header, sidebar (sibling pages + contents) and body.
 *
 *   source   the markdown. Its first "# " line is the title, the paragraph under it the intro.
 *   nav      label of the nav entry to mark as current
 *   kicker   small label above the title
 *   crumb    { label, href } link back to a parent page, shown before the kicker
 *   group    { title, items: [{ label, href, current } | { heading }] } sibling pages for the sidebar
 *   pager    { prev, next } each { label, href }, shown under the body
 *   folds    treat "#### " headings as fold-out entries
 *   open     with folds: show the entries open, as a list
 *   search   show a filter box over the entries
 *   page     instead of markdown: { title, intro, toc: [{ level, text, id }], render(query) }
 *   hints    [{ key, label, href }] key hints under the body
 *   bg       a picture (path under public/) behind the header, dimmed so the title reads
 *   topBar   no sidebar: the body takes the full width and "On this page" is a bar pinned under the
 *            nav at every screen size (the guides). Without it, the sidebar becomes that bar only on
 *            small screens.
 */
export default function Doc({ source = '', page, nav, kicker, crumb, group, pager, folds = false, open = false, search = false, hints = [], topBar = false, bg }) {
  const { title, intro, body } = useMemo(() => {
    if (page) return { title: page.title, intro: page.intro, body: '' };
    const m = source.match(/^#\s+(.+)\r?\n+([\s\S]*?)(?=^##\s)/m);
    return m
      ? { title: m[1].trim(), intro: m[2].trim(), body: source.slice(m.index + m[0].length) }
      : { title: '', intro: '', body: source };
  }, [source, page]);
  const toc = useMemo(() => (page ? page.toc : headings(body)), [body, page]);
  const [active, setActive] = useState(toc[0]?.id);
  const [query, setQuery] = useState('');
  const bar = useRef(null);
  const tocList = useRef(null);
  // The top-level section being read: the bar on small screens shows only those.
  const section = useMemo(() => {
    // One section shown at a time (tabs): it is the one being read.
    const current = toc.find((h) => h.current)?.id;
    if (current) return current;
    let cur = null;
    for (const h of toc) {
      if (h.level <= 2) cur = h.id;
      if (h.id === active) break;
    }
    return cur;
  }, [toc, active]);

  // On small screens the contents are one sideways-scrolling bar: keep the current section in view.
  useEffect(() => {
    const ul = tocList.current;
    const li = ul?.querySelector('.is-section');
    if (!li || ul.scrollWidth <= ul.clientWidth) return;
    const left = li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2;
    ul.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [section]);

  useEffect(
    () =>
      onScroll((y, vh) => {
        const max = document.documentElement.scrollHeight - vh;
        if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? clamp01(y / max) : 0})`;
        // The last heading that has passed the top third of the screen is the one being read (or, when
        // only one section is shown at a time, that one: a `current` entry).
        let cur = toc.find((h) => h.current)?.id ?? toc[0]?.id;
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
      <Nav current={nav} />
      <div className="progress" ref={bar} />
      <header className={`doc-head ${bg ? 'doc-head--bg' : ''}`} style={bg ? { '--doc-bg': `url(${url(bg)})` } : undefined}>
        <div className="wrap">
          <p className="kicker">
            {crumb && (
              <>
                <a href={crumb.href}>{crumb.label}</a>
                <i className="kicker__sep" />
              </>
            )}
            {kicker}
          </p>
          <h1>{title}</h1>
          {intro && <p className="lead">{intro}</p>}
        </div>
      </header>

      {topBar && toc.length > 1 && (
        <nav className="tocbar" aria-label="On this page">
          <ul className="tocbar__list" ref={tocList}>
            {toc
              .filter((h) => h.level <= 2)
              .map((h) => (
                <li key={h.id} className={h.id === section ? 'is-section' : ''}>
                  <a href={`#${h.id}`}>{h.text}</a>
                </li>
              ))}
          </ul>
        </nav>
      )}

      <div className={`wrap doc ${topBar ? 'doc--bar' : ''}`}>
        {!topBar && (
        <aside className="doc__side">
          {group && (
            <nav className="toc toc--group" aria-label={group.title}>
              <p className="toc__title">
                <Icon name="menu" size={15} /> {group.title}
              </p>
              <ul>
                {group.items.map((item) =>
                  item.heading ? (
                    <li key={item.heading} className="toc__head">
                      {item.heading}
                    </li>
                  ) : (
                    <li key={item.href} className={item.current ? 'is-active' : ''}>
                      <a href={item.href} aria-current={item.current ? 'page' : undefined}>
                        {item.label}
                      </a>
                    </li>
                  )
                )}
              </ul>
            </nav>
          )}
          {toc.length > 1 && (
            <nav className="toc toc--page" aria-label="On this page">
              <p className="toc__title">
                <Icon name="menu" size={15} /> On this page
              </p>
              <ul ref={tocList}>
                {toc.map((h) => (
                  <li key={h.id} className={`toc__l${h.level} ${h.id === active ? 'is-active' : ''} ${h.id === section ? 'is-section' : ''}`}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </aside>
        )}

        <main className="doc__body">
          {search && (
            <label className="search">
              <Icon name="search" size={18} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${title}`}
                aria-label={`Search ${title}`}
              />
              {query && (
                <button onClick={() => setQuery('')} aria-label="Clear search">
                  <Icon name="close" size={16} />
                </button>
              )}
            </label>
          )}

          {page ? (
            page.render(query)
          ) : (
            <Md folds={folds} open={open} query={query}>
              {body}
            </Md>
          )}

          {pager && (pager.prev || pager.next) && (
            <nav className="pager" aria-label="More pages">
              {pager.prev ? (
                <a className="pager__prev" href={pager.prev.href}>
                  <small>Previous</small>
                  <span>{pager.prev.label}</span>
                </a>
              ) : (
                <span />
              )}
              {pager.next && (
                <a className="pager__next" href={pager.next.href}>
                  <small>Next</small>
                  <span>{pager.next.label}</span>
                </a>
              )}
            </nav>
          )}

          <div className="hints">
            {hints.map((h) => (
              <a href={h.href} key={h.label}>
                <Key>{h.key}</Key> {h.label}
              </a>
            ))}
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
