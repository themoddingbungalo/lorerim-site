import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import Icon from './Icons.jsx';
import Md, { slugify } from './Md.jsx';
import { Inline } from './Browser.jsx';

/**
 * Questline timelines (Main Quests). `data` is
 *   { startsTitle, lines: [{ id, title, start: { reqs, t }, steps: [{ quest, note, skipped, side, mods }] }] }
 * where a mod is { id, name, tag, sum, body (markdown) }. The start cards at the top say how each
 * questline begins and choose which timeline is shown; the address follows the choice (#<line id>),
 * and #<mod id> (a search result, a link inside a body) shows that mod's line with the mod open.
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

/** Contents bar entries: the start panel, then the three lines (the one on show marked current). */
export const timelineToc = (data, line) => [
  { level: 2, text: data.startsTitle, id: slugify(data.startsTitle) },
  ...data.lines.map((l) => ({ level: 2, text: l.title, id: l.id, current: l.id === line })),
];

export default function Timeline({ data, line, choose }) {
  const shown = data.lines.find((l) => l.id === line) ?? data.lines[0];
  return (
    <div className="qline">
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

      <section className="qtrack" aria-labelledby={shown.id}>
        <header className="qtrack__head">
          <h2 id={shown.id}>{shown.title}</h2>
          <span className="browser__count">
            {shown.steps.filter((s) => !s.side).length} quests · {mods(shown).length} changes
          </span>
        </header>
        <ol className="qtrack__steps">
          {shown.steps.map((s) => (
            <li
              key={s.quest}
              className={['qstep', s.mods ? 'has-mods' : '', s.skipped ? 'is-skipped' : '', s.side ? 'is-side' : ''].join(' ').trim()}
            >
              <i className="qstep__dot" aria-hidden="true" />
              <p className="qstep__quest">
                {s.side ? <small>Alongside</small> : null}
                <span>{s.quest}</span>
                {s.skipped && <small className="qstep__skipped">{s.skipped}</small>}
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
      </section>
    </div>
  );
}
