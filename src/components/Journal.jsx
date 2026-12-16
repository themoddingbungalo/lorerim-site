import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Icon, { Key } from './Icons.jsx';
import Md from './Md.jsx';

/**
 * A quest journal, laid out like Norden UI's Quest Journal Overhaul patch (Quest Expansions). `data` is
 *   { intro, spoilers, levels, groups: [{ id, title, icon, blurb, quests: [quest] }] }
 * and a quest is { id, name, mod, place, hold, level, kind, minor, sum, start, steps, stepsTitle, more: [{ h, t }] }
 * (markdown in sum, start, each step and each `more` body). The list of quests is on the left, grouped; the
 * chosen quest's page is on the right. `start` is always shown; the steps and `more` are spoilers, hidden until
 * asked for. `kind: 'new'` marks a quest that adds a whole new quest (a "!" in the list), `level` the level it
 * opens at (dimmed in the list when the level bar is below it), `minor` a one-line tweak (hidden by "Hide minor").
 * The address follows the chosen quest (#<quest id>). On phones the list and the page take turns.
 * Ticked steps, the level and the switches last until the page is reloaded.
 */

const hashId = () => decodeURIComponent(location.hash.slice(1));
const motion = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const narrow = () => matchMedia('(max-width: 900px)').matches;
const MAX_LEVEL = 50;

/** Search-index and checker helper: every quest with its group. */
export const journalQuests = (data) => data.groups.flatMap((g) => g.quests.map((q) => ({ ...q, group: g })));

export default function Journal({ data }) {
  const all = journalQuests(data);
  const find = (id) => all.find((q) => q.id === id) ?? null;
  const [sel, setSel] = useState(() => find(hashId())?.id ?? null);
  const [spoilers, setSpoilers] = useState(false);
  const [hideMinor, setHideMinor] = useState(false);
  const [level, setLevel] = useState(null);
  const [ticked, setTicked] = useState(() => new Set());
  const root = useRef(null);
  const listRef = useRef(null);

  const quest = find(sel) ?? all[0];
  const locked = (q) => q.level && level != null && level < q.level;

  // Follow the address: a search result or a link to #<quest id> picks that quest.
  useEffect(() => {
    const follow = () => {
      const q = find(hashId());
      flushSync(() => setSel(q?.id ?? null));
      if (q) root.current?.scrollIntoView({ block: 'start', behavior: motion() });
    };
    addEventListener('hashchange', follow);
    addEventListener('popstate', follow);
    return () => {
      removeEventListener('hashchange', follow);
      removeEventListener('popstate', follow);
    };
  });

  // V shows or hides spoilers, H hides minor tweaks: the keycaps in the hints are real keys.
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')) return;
      const k = e.key.toLowerCase();
      if (k === 'v') setSpoilers((s) => !s);
      else if (k === 'h') setHideMinor((h) => !h);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const pick = (id) => {
    history.pushState(null, '', `#${id}`);
    flushSync(() => setSel(id));
    // On a phone the page replaces the list: start it at the top.
    if (narrow()) root.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
  };

  const back = () => {
    const id = sel;
    history.pushState(null, '', location.pathname + location.search);
    flushSync(() => setSel(null));
    const row = listRef.current?.querySelector(`[data-id="${id}"]`);
    row?.scrollIntoView({ block: 'center', behavior: 'auto' });
    row?.focus({ preventScroll: true });
  };

  // Arrow keys move through the list, like the game's menu.
  const onListKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const rows = [...listRef.current.querySelectorAll('.jlist__q')];
    const i = rows.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    rows[Math.min(rows.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
  };

  const tick = (key) =>
    setTicked((t) => {
      const n = new Set(t);
      n.has(key) ? n.delete(key) : n.add(key);
      return n;
    });

  const hasSpoilers = Boolean(quest.steps?.length || quest.more?.length);

  return (
    <div className={`journal${sel ? ' has-sel' : ''}`} ref={root}>
      {data.spoilers && (
        <div className="journal__note">
          <Md>{data.spoilers}</Md>
        </div>
      )}

      <div className="journal__frame">
        <nav className="jlist" aria-label="Quests" ref={listRef} onKeyDown={onListKey}>
          <div className="jlist__head">
            <span className="jlist__title">Quests</span>
            <span className="jlist__count">{all.length}</span>
            <span className="jlist__legend">
              <span className="jlist__mark" aria-hidden="true">!</span> Adds a new quest
            </span>
          </div>
          <div className="jlist__scroll">
            {data.groups.map((g) => {
              const quests = g.quests.filter((q) => !(hideMinor && q.minor));
              return (
                <section key={g.id} className="jlist__group" aria-labelledby={g.id}>
                  <h2 id={g.id} className="jlist__gtitle">
                    {g.title}
                  </h2>
                  <ul>
                    {quests.map((q) => {
                      const cur = q.id === quest.id;
                      return (
                        <li key={q.id}>
                          <a
                            href={`#${q.id}`}
                            data-id={q.id}
                            className={`jlist__q${cur ? ' is-current' : ''}${locked(q) ? ' is-locked' : ''}${q.minor ? ' is-minor' : ''}`}
                            aria-current={cur ? 'true' : undefined}
                            onClick={(e) => {
                              e.preventDefault();
                              pick(q.id);
                            }}
                          >
                            <span className="jlist__mark" aria-hidden="true" title={locked(q) ? `Opens at level ${q.level}` : q.kind === 'new' ? 'Adds a new quest' : undefined}>
                              {locked(q) ? <Icon name="key" size={13} /> : q.kind === 'new' ? '!' : ''}
                            </span>
                            <span className="jlist__name">{q.name}</span>
                            {q.kind === 'new' && <span className="sr-only"> (adds a new quest)</span>}
                            {locked(q) && <span className="sr-only"> (opens at level {q.level})</span>}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>

          <div className="jlist__foot">
            <div className="jlevel">
              <label className="jlevel__label" htmlFor="jlevel">
                Level <output className="jlevel__n">{level ?? 'Any'}</output>
              </label>
              <input
                id="jlevel"
                type="range"
                min="1"
                max={MAX_LEVEL}
                value={level ?? MAX_LEVEL}
                style={{ '--fill': `${(((level ?? MAX_LEVEL) - 1) / (MAX_LEVEL - 1)) * 100}%` }}
                onChange={(e) => setLevel(Number(e.target.value))}
                aria-describedby="jlevel-help"
              />
              {level != null && (
                <button type="button" className="jlevel__any" onClick={() => setLevel(null)}>
                  Any
                </button>
              )}
            </div>
            <p id="jlevel-help" className="jlevel__help">
              Set your level to dim the quests that haven't opened yet.
            </p>
            <div className="jhints">
              <button type="button" className="jhint" aria-pressed={hideMinor} onClick={() => setHideMinor((h) => !h)}>
                <Key>H</Key> {hideMinor ? 'Show minor' : 'Hide minor'}
              </button>
            </div>
          </div>
        </nav>

        <article className="jpage" id={quest.id} aria-labelledby={`${quest.id}-title`}>
          <button type="button" className="jpage__back" onClick={back}>
            <Icon name="arrow" size={14} className="jpage__back-i" /> All quests
          </button>

          <div className="jpage__hints">
            {hasSpoilers && (
              <button type="button" className="jhint" aria-pressed={spoilers} onClick={() => setSpoilers((s) => !s)}>
                <Key>V</Key> {spoilers ? 'Hide spoilers' : 'Show spoilers'}
              </button>
            )}
            <span className="jpage__mod">{quest.mod}</span>
          </div>

          <header className="jpage__head">
            <span className="jpage__icon" aria-hidden="true">
              <Icon name={quest.group.icon} size={22} />
            </span>
            <div>
              <h2 id={`${quest.id}-title`} className="jpage__title">
                {quest.name}
              </h2>
              <p className="jpage__where">{quest.hold === 'Skyrim' ? `${quest.place}, Skyrim` : `${quest.place}, ${quest.hold}`}</p>
            </div>
          </header>

          {(quest.level || quest.kind === 'new') && (
            <ul className="jpage__tags">
              {quest.level && (
                <li className={locked(quest) ? 'is-locked' : ''}>
                  {locked(quest) ? `Opens at level ${quest.level}, you are ${level}` : `Opens at level ${quest.level}`}
                </li>
              )}
              {quest.kind === 'new' && <li>Adds a new quest</li>}
            </ul>
          )}

          <div className="jpage__sum">
            <Md>{quest.sum}</Md>
          </div>

          {quest.start && (
            <section className="jpage__start">
              <h3 className="jpage__h">How to start</h3>
              <Md>{quest.start}</Md>
            </section>
          )}

          {hasSpoilers &&
            (spoilers ? (
              <div className="jpage__spoilers">
                {quest.steps?.length > 0 && (
                  <section className="jobj">
                    <h3 className="jpage__h">
                      <Icon name="down" size={14} /> Objectives{quest.stepsTitle && <span className="jobj__sub">{quest.stepsTitle}</span>}
                    </h3>
                    <ol className="jobj__list">
                      {quest.steps.map((s, i) => {
                        const key = `${quest.id}:${i}`;
                        const done = ticked.has(key);
                        return (
                          <li key={key}>
                            <button type="button" className={`jobj__step${done ? ' is-done' : ''}`} aria-pressed={done} onClick={() => tick(key)}>
                              <span className="jobj__box" aria-hidden="true">
                                {done ? <svg viewBox="0 0 16 16"><path d="M2.5 8.5l3.5 3.5 7.5-8" /></svg> : null}
                              </span>
                              <span className="jobj__t">
                                <Md>{s}</Md>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                    <p className="jobj__hint">Tick steps off as you go. They clear when you reload the page.</p>
                  </section>
                )}
                {quest.more?.map((m) => (
                  <section key={m.h} className={`jpage__more${/^warning/i.test(m.h) ? ' is-warning' : ''}`}>
                    <h3 className="jpage__h">{m.h}</h3>
                    <Md>{m.t}</Md>
                  </section>
                ))}
              </div>
            ) : (
              <button type="button" className="jpage__veil" onClick={() => setSpoilers(true)}>
                <Icon name="eye" size={18} />
                <span>
                  {[quest.steps?.length && 'Walkthrough', ...(quest.more ?? []).map((m) => m.h.replace(/\s*\(.*\)$/, ''))]
                    .filter(Boolean)
                    .filter((x, i, a) => a.indexOf(x) === i)
                    .join(' · ')}
                </span>
                <span className="jpage__veil-go">
                  <Key>V</Key> Show spoilers
                </span>
              </button>
            ))}

          {quest.group.blurb && (
            <details className="jpage__about">
              <summary>About {quest.group.title}</summary>
              <Md>{quest.group.blurb}</Md>
            </details>
          )}
        </article>
      </div>

      {data.levels && (
        <details className="journal__levels">
          <summary>How LoreRim sets quest levels</summary>
          <Md>{data.levels}</Md>
        </details>
      )}
    </div>
  );
}
