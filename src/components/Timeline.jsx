import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Icon from './Icons.jsx';
import Md, { headings, slugify } from './Md.jsx';
import { Inline } from './Browser.jsx';
import { url } from '../config.js';

/**
 * Questline timelines (Main Quests, Factions). `data` is
 *   { startsTitle, lines: [{ id, title, blurb, start: { reqs, t }, gates, steps: [{ quest, note, skipped, side, rank, mods }], ranks }] }
 * where a mod is { id, name, tag, sum, body (markdown) }. Optional, per line: `gates`
 * ({ title, items: [{ t } or { gate }], note }), what holds you back between quests, drawn as a strip over the
 * line; `rank` on a step, the rank that quest earns; and `ranks` ({ items: [{ name, quest }], gear:
 * [{ piece, t, v } or { piece, t, rank }], boon, note }), the guild's ranks, as buttons that choose the rank its gear's
 * values are shown at, after the line (Faction Ranks; see `effect` below for `v`). `ranks.figures`
 * ([{ src, alt, caption }]) are renders of the gear, shown beside the table: the look doesn't change with rank. The start cards at the top say how each
 * questline begins and choose which timeline is shown; the address follows the choice (#<line id>),
 * and #<mod id> (a search result, a link inside a body) shows that mod's line with the mod open. With `"picker": "banners"`
 * (Factions) the start cards are banners instead (`banner` on each line; `bannerCredit`), and `ranksAbout` (markdown)
 * explains the ranks at the top of each guild's ranks section.
 * With `"picker": "journal"` (Main Quests) the start cards are a Quest Journal frame
 * (LineJournal, below): the lines on the left, the line on show on the right; `listTitle` and `startTitle` rename the
 * list and the start panel.
 */
export const TAGS = {
  choice: 'Choice',
  new: 'New quest',
  change: 'Changed',
  harder: 'Harder',
  skip: 'Skipped',
  help: 'Help',
  side: 'Side quest',
  unlock: 'Unlocks',
};

const hashId = () => decodeURIComponent(location.hash.slice(1));
const motion = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const mods = (line) => line.steps.flatMap((s) => s.mods ?? []);

/** The line an id points at: the line itself, or the line holding that mod. */
function lineOf(data, id) {
  return data.lines.find((l) => l.id === id || mods(l).some((m) => m.id === id))?.id ?? null;
}

/** The questline on show, kept in step with the address. Returns [line id, choose]. */
export function useTimeline(data) {
  const [line, setLine] = useState(() => lineOf(data, hashId()) ?? data.lines[0].id);
  useEffect(() => {
    const follow = () => {
      const id = hashId();
      const l = lineOf(data, id);
      if (!l) return;
      flushSync(() => setLine(l));
      const el = document.getElementById(id);
      if (el?.tagName === 'DETAILS') el.open = true;
      el?.scrollIntoView({ block: 'start', behavior: motion() });
    };
    // Arriving on a mod's address: open it once it is drawn.
    const first = document.getElementById(hashId());
    if (first?.tagName === 'DETAILS') first.open = true;
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, [data]);
  const choose = (id) => {
    history.pushState(null, '', `#${id}`);
    flushSync(() => setLine(id));
  };
  return [line, choose];
}

/**
 * Contents bar entries: the lead's headings and the start panel, then the lines (the one on show marked
 * current). With `"toc": "lines"` in the data, just the lines (Factions); with `"picker": "journal"`, none
 * (Main Quests: the journal's list is the contents).
 */
export const timelineToc = (data, line) =>
  data.picker === 'journal'
    ? []
    : [
        ...(data.toc === 'lines' ? [] : [...headings(data.lead || ''), { level: 2, text: data.startsTitle, id: slugify(data.startsTitle) }]),
        ...data.lines.map((l) => ({ level: 2, text: l.title, id: l.id, current: l.id === line })),
      ];

export default function Timeline({ data, line, choose }) {
  const shown = data.lines.find((l) => l.id === line) ?? data.lines[0];
  if (data.picker === 'journal') return <LineJournal data={data} shown={shown} choose={choose} />;
  return (
    <div className="qline">
      {data.lead && <Md>{data.lead}</Md>}
      {data.picker === 'banners' ? (
        <Banners data={data} shown={shown} choose={choose} />
      ) : (
        <section className="qstarts" aria-labelledby={slugify(data.startsTitle)}>
          <h2 id={slugify(data.startsTitle)}>{data.startsTitle}</h2>
          <ul className="qstarts__grid">
            {data.lines.map((l) => (
              <li key={l.id}>
                <a
                  className={`qstart ${l.id === shown.id ? 'is-current' : ''}`}
                  href={`#${l.id}`}
                  aria-current={l.id === shown.id ? 'true' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    choose(l.id);
                  }}
                >
                  <b className="qstart__title">{l.title}</b>
                  <ul className="qstart__reqs">
                    {l.start.reqs.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                  <span className="qstart__t">
                    <Inline>{l.start.t}</Inline>
                  </span>
                  <span className="card__go">
                    {mods(l).length} changes <Icon name="arrow" size={16} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Track data={data} shown={shown} />
    </div>
  );
}

/** The questline on show: its quests down a line, each with what LoreRim changes in it. */
function Track({ data, shown }) {
  return (
    <section className="qtrack" aria-labelledby={shown.id}>
      <header className="qtrack__head">
        <h2 id={shown.id}>{shown.title}</h2>
        <span className="browser__count">
          {shown.steps.filter((s) => !s.side).length > 0 && <>{shown.steps.filter((s) => !s.side).length} quests · </>}
          {mods(shown).length} changes
        </span>
      </header>
      {shown.blurb && (
        <p className="qtrack__blurb">
          <Inline>{shown.blurb}</Inline>
        </p>
      )}
      {shown.gates && <Gates gates={shown.gates} />}
      <ol className="qtrack__steps">
        {shown.steps.map((s) => (
          <li key={s.quest} className={['qstep', s.mods ? 'has-mods' : '', s.skipped ? 'is-skipped' : '', s.side ? 'is-side' : ''].join(' ').trim()}>
            <i className="qstep__dot" aria-hidden="true" />
            <p className="qstep__quest">
              {s.side ? <small>Alongside</small> : null}
              <span>{s.quest}</span>
              {s.skipped && <small className="qstep__skipped">{s.skipped}</small>}
              {s.rank && shown.ranks && (
                <small className="qstep__rank">
                  Rank {s.rank}: {shown.ranks.items[s.rank - 1]?.name}
                </small>
              )}
            </p>
            {s.note && (
              <p className="qstep__note">
                <Inline>{s.note}</Inline>
              </p>
            )}
            {s.mods && (
              <ul className="qstep__mods">
                {s.mods.map((m) => (
                  <li key={m.id}>
                    <details className={`qmod qmod--${m.tag}`} id={m.id}>
                      <summary>
                        <span className="qmod__tag">{TAGS[m.tag] ?? m.tag}</span>
                        <span className="qmod__name">{m.name}</span>
                        <span className="qmod__sum">
                          <Inline>{m.sum}</Inline>
                        </span>
                        <Icon name="down" size={15} />
                      </summary>
                      <div className="qmod__body">
                        <Md>{m.body}</Md>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      {shown.ranks && <Ranks title={shown.title} ranks={shown.ranks} about={data.ranksAbout} />}
    </section>
  );
}

const narrow = () => matchMedia('(max-width: 900px)').matches;

/**
 * Main Quests' picker: the Quest Journal's frame (components/Journal.jsx, its styles). The questlines are listed on
 * the left; the chosen line's start and timeline are the page on the right. On phones the list and the page take
 * turns, as in the journal.
 */
function LineJournal({ data, shown, choose }) {
  const frame = useRef(null);
  const listRef = useRef(null);
  // On phones: whether a line is open (the page) or not (the list).
  const [open, setOpen] = useState(() => Boolean(lineOf(data, hashId())));
  useEffect(() => {
    const follow = () => setOpen(Boolean(lineOf(data, hashId())));
    addEventListener('hashchange', follow);
    addEventListener('popstate', follow);
    return () => {
      removeEventListener('hashchange', follow);
      removeEventListener('popstate', follow);
    };
  }, [data]);

  const pick = (id) => {
    if (id !== shown.id || !hashId()) choose(id);
    flushSync(() => setOpen(true));
    // Bring the page's top into view when it is off screen (or, on a phone, has just replaced the list).
    const top = frame.current?.getBoundingClientRect().top ?? 0;
    if (narrow() || top < 0) frame.current?.scrollIntoView({ block: 'start', behavior: narrow() ? 'auto' : motion() });
  };

  const back = () => {
    const id = shown.id;
    history.pushState(null, '', location.pathname + location.search);
    flushSync(() => setOpen(false));
    const row = listRef.current?.querySelector(`[data-line="${id}"]`);
    row?.scrollIntoView({ block: 'center', behavior: 'auto' });
    row?.focus({ preventScroll: true });
  };

  // Arrow keys move through the list, as in the journal.
  const onListKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const rows = [...listRef.current.querySelectorAll('.jlist__q')];
    const i = rows.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    rows[Math.min(rows.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
  };

  const quests = (l) => l.steps.filter((s) => !s.side).length;
  return (
    <div className={`journal qjournal${open ? ' has-sel' : ''}`}>
      {data.lead && <Md>{data.lead}</Md>}
      <div className="journal__frame" ref={frame}>
        <nav className="jlist" aria-label={data.listTitle ?? 'Questlines'} ref={listRef} onKeyDown={onListKey}>
          <div className="jlist__head">
            <span className="jlist__title">{data.listTitle ?? 'Questlines'}</span>
            <span className="jlist__count">{data.lines.length}</span>
          </div>
          <ul className="jlist__scroll qjournal__lines">
            {data.lines.map((l) => {
              const on = l.id === shown.id;
              return (
                <li key={l.id}>
                  <a
                    href={`#${l.id}`}
                    data-line={l.id}
                    className={`jlist__q qjournal__line${on ? ' is-current' : ''}`}
                    aria-current={on ? 'true' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      pick(l.id);
                    }}
                  >
                    <span className="jlist__name">
                      {l.title}
                      <small>
                        {quests(l)} quests · {mods(l).length} changes
                      </small>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <article className="jpage qjournal__page" aria-label={shown.title}>
          <button type="button" className="jpage__back" onClick={back}>
            <Icon name="arrow" size={14} className="jpage__back-i" /> All {(data.listTitle ?? 'Questlines').toLowerCase()}
          </button>
          <section className="jpage__start qjournal__start">
            <h3 className="jpage__h">{data.startTitle ?? 'How it starts'}</h3>
            <ul className="qstart__reqs">
              {shown.start.reqs.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="qstart__t">
              <Inline>{shown.start.t}</Inline>
            </p>
          </section>
          <Track data={data} shown={shown} />
        </article>
      </div>
    </div>
  );
}

/** What holds you back between quests: quests and the gates between them, in a row. */
function Gates({ gates }) {
  return (
    <div className="qgates">
      <p className="picker__label">{gates.title}</p>
      <ol className="qgates__row">
        {gates.items.map((x, i) =>
          x.gate ? (
            <li className="qgates__gate" key={i}>
              <span>{x.gate}</span>
            </li>
          ) : (
            <li className="qgates__step" key={i}>
              {x.t}
            </li>
          ),
        )}
      </ol>
      {gates.note && (
        <p className="qgates__note">
          <Inline>{gates.note}</Inline>
        </p>
      )}
    </div>
  );
}

/**
 * A piece's effect at a rank: `t` with {0}, {1}... filled from `v` ([base, step, cap?] per number).
 * Rank 0 is the piece worn alone (or without the full set); at rank n with the full set each number is
 * base + n × step, as the Faction Ranks plugin's enchantments are built.
 */
const effect = (g, rank) =>
  g.t.replace(/\{(\d)\}/g, (_, i) => {
    const [base, step, cap = Infinity] = g.v[i];
    return String(Math.min(cap, base + rank * step));
  });

/** A guild's five ranks as buttons (the quest that earns each), and what its gear does at the chosen rank. */
function Ranks({ title, ranks, about }) {
  const [rank, setRank] = useState(1);
  return (
    <div className="qranks">
      <h3>Ranks and guild gear</h3>
      {about ? (
        <div className="qranks__about">
          <Md>{about}</Md>
        </div>
      ) : (
        <p className="qranks__hint">Choose a rank to see what the full set does at it.</p>
      )}
      <ol className="qranks__ladder">
        {ranks.items.map((r, i) => (
          <li key={r.name}>
            <button type="button" aria-pressed={rank === i + 1} onClick={() => setRank(i + 1)}>
              <span className="qranks__n">Rank {i + 1}</span>
              <b>{r.name}</b>
              <small>{r.quest}</small>
            </button>
          </li>
        ))}
      </ol>
      <p className="qranks__chosen" aria-live="polite">
        Rank {rank}: <b>{ranks.items[rank - 1].name}</b>, earned with {ranks.items[rank - 1].quest}
      </p>
      <div className="qranks__body">
        {ranks.figures && (
          <div className="qranks__figs">
            {ranks.figures.map((f) => (
              <figure key={f.src}>
                <img src={url(f.src)} alt={f.alt} loading="lazy" decoding="async" />
                {f.caption && <figcaption>{f.caption}</figcaption>}
              </figure>
            ))}
          </div>
        )}
        <table className="qranks__gear">
          <thead>
            <tr>
              <th scope="col">{title} gear</th>
              <th scope="col">Worn alone</th>
              <th scope="col" aria-live="polite">
                Rank {rank}, full set
              </th>
            </tr>
          </thead>
          <tbody>
            {ranks.gear.map((g) => (
              <tr key={g.piece}>
                <th scope="row">{g.piece}</th>
                <td>{g.v ? effect(g, 0) : g.t}</td>
                <td data-rank={`Rank ${rank}, full set: `}>{g.v ? effect(g, rank) : g.rank}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ranks.boon && (
        <p className="qranks__boon">
          <Inline>{ranks.boon}</Inline>
        </p>
      )}
      {ranks.note && (
        <p className="qranks__note">
          <Inline>{ranks.note}</Inline>
        </p>
      )}
    </div>
  );
}

/**
 * Factions' picker: each line's banner (`banner`: one picture, or two side by side for the Civil War) hanging
 * from a rail. The chosen banner hangs lower and lit; how to join it is shown beneath.
 */
function Banners({ data, shown, choose }) {
  // On a phone the row scrolls sideways: keep the chosen banner in view (without moving the page).
  const hall = useRef(null);
  useEffect(() => {
    const box = hall.current;
    const el = box?.querySelector('.qbanner.is-current');
    if (!box || !el || box.scrollWidth <= box.clientWidth) return;
    const b = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    box.scrollLeft += r.left + r.width / 2 - (b.left + b.width / 2);
  }, [shown.id]);
  return (
    <section className="qbanners" aria-labelledby={slugify(data.startsTitle)}>
      <h2 id={slugify(data.startsTitle)} className="qbanners__title">
        {data.startsTitle}
      </h2>
      <div className="qbanners__hall" ref={hall}>
        <span className="qbanners__rail" aria-hidden="true" />
        <ul className="qbanners__row">
          {data.lines.map((l) => {
            const on = l.id === shown.id;
            return (
              <li key={l.id}>
                <a
                  className={`qbanner${on ? ' is-current' : ''}`}
                  href={`#${l.id}`}
                  aria-current={on ? 'true' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    choose(l.id);
                  }}
                >
                  <span className="qbanner__cloth">
                    {[].concat(l.banner ?? []).map((src) => (
                      <img key={src} src={url(src)} alt="" loading="lazy" decoding="async" />
                    ))}
                  </span>
                  <b className="qbanner__name">{l.title}</b>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="qbanners__join" aria-live="polite">
        <p className="qbanners__kicker">How to join</p>
        <ul className="qstart__reqs">
          {shown.start.reqs.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="qstart__t">
          <Inline>{shown.start.t}</Inline>
        </p>
      </div>
      {data.bannerCredit && (
        <p className="qbanners__credit">
          <Inline>{data.bannerCredit}</Inline>
        </p>
      )}
    </section>
  );
}
