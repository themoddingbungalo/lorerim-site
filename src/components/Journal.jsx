import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Icon, { Key } from './Icons.jsx';
import Md from './Md.jsx';
import MapView from './MapView.jsx';
import { Inline } from './Browser.jsx';
import { url } from '../config.js';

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
 *
 * Optional: `listTitle` (default "Quests"), `levelBar: false` to drop the level bar, `journalTitle` (a heading over the
 * journal), `startTitle` on a quest (instead of "How to start"), and `board` (Creation Club): a filterable grid of
 * tiles shown above the journal, `{ id, title, lead, statuses: [{ id, label, t }], items: [{ id, name, kind, status, t,
 * entry, home }] }`, where `entry` is the id of a journal quest the tile opens and `home` a site path it links to.
 *
 * New Quests adds: `filter` ({ title, t }), a panel above the journal with the level bar and a button per requirement
 * (`needs` on the quests, e.g. "Chasing Echoes"): ticking what you have done dims the quests you can't start yet;
 * `rec`, a suggested level (shown, not filtered); `image`, a screenshot on the quest's page; and `startMap`
 * ({ title, hint, maps }), a map above with a pin where each quest starts (`at`, `map` and `startPlace` on the quest;
 * `extra` for activities with many places, shown only when their switch is on, labelled `extraLabel`), each opening its quest.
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
  // The requirement filter (New Quests): what the reader has done; null until they tick something.
  const [done, setDone] = useState(null);
  const needsAll = [...new Set(all.flatMap((q) => q.needs ?? []))];
  const root = useRef(null);
  const listRef = useRef(null);
  const frame = useRef(null);
  const levelBar = data.levelBar !== false;
  const anyNew = all.some((q) => q.kind === 'new');

  const quest = find(sel) ?? all[0];
  const missing = (q) => (done ? (q.needs ?? []).filter((n) => !done.has(n)) : []);
  const locked = (q) => Boolean((q.level && level != null && level < q.level) || missing(q).length);
  const toggleDone = (n) =>
    setDone((d) => {
      const x = new Set(d ?? []);
      x.has(n) ? x.delete(n) : x.add(n);
      return x;
    });

  // Follow the address: a search result or a link to #<quest id> picks that quest.
  useEffect(() => {
    const follow = () => {
      const q = find(hashId());
      flushSync(() => setSel(q?.id ?? null));
      if (q) frame.current?.scrollIntoView({ block: 'start', behavior: motion() });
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

  const pick = (id, scroll = narrow()) => {
    history.pushState(null, '', `#${id}`);
    flushSync(() => setSel(id));
    // On a phone the page replaces the list, and from the board the journal is further down: bring it into view.
    if (scroll)
      frame.current?.scrollIntoView({
        block: 'start',
        behavior: narrow() ? 'auto' : motion(),
      });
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
      {data.board && <Board board={data.board} pick={(id) => pick(id, true)} />}
      {data.startMap && <StartMap map={data.startMap} quests={all} />}
      {data.filter && (
        <section className="jfilter" aria-labelledby="jfilter-title">
          <h2 id="jfilter-title" className="jfilter__title">
            {data.filter.title}
          </h2>
          {data.filter.t && <p className="jfilter__t">{data.filter.t}</p>}
          <div className="jfilter__row">
            <div className="jlevel">
              <label className="jlevel__label" htmlFor="jfilter-level">
                Level <output className="jlevel__n">{level ?? 'Any'}</output>
              </label>
              <input
                id="jfilter-level"
                type="range"
                min="1"
                max={MAX_LEVEL}
                value={level ?? MAX_LEVEL}
                style={{ '--fill': `${(((level ?? MAX_LEVEL) - 1) / (MAX_LEVEL - 1)) * 100}%` }}
                onChange={(e) => setLevel(Number(e.target.value))}
              />
            </div>
            <div className="jfilter__needs" role="group" aria-label="Quests and steps you have done">
              {needsAll.map((n) => (
                <button key={n} type="button" aria-pressed={Boolean(done?.has(n))} onClick={() => toggleDone(n)}>
                  <span className="jfilter__box" aria-hidden="true" />
                  {n}
                </button>
              ))}
            </div>
            {(level != null || done) && (
              <button
                type="button"
                className="jlevel__any"
                onClick={() => {
                  setLevel(null);
                  setDone(null);
                }}
              >
                Reset
              </button>
            )}
          </div>
          {(level != null || done) && (
            <p className="jfilter__count" aria-live="polite">
              You can start {all.filter((q) => !locked(q)).length} of {all.length} quests.
            </p>
          )}
        </section>
      )}

      {data.journalTitle && (
        <h2 className="journal__title" id="journal">
          {data.journalTitle}
        </h2>
      )}
      {data.spoilers && (
        <div className="journal__note">
          <Md>{data.spoilers}</Md>
        </div>
      )}

      <div className="journal__frame" ref={frame}>
        <nav className="jlist" aria-label={data.listTitle ?? 'Quests'} ref={listRef} onKeyDown={onListKey}>
          <div className="jlist__head">
            <span className="jlist__title">{data.listTitle ?? 'Quests'}</span>
            <span className="jlist__count">{all.length}</span>
            {anyNew && (
              <span className="jlist__legend">
                <span className="jlist__mark" aria-hidden="true">
                  !
                </span>{' '}
                Adds a new quest
              </span>
            )}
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
                            <span
                              className="jlist__mark"
                              aria-hidden="true"
                              title={
                                locked(q)
                                  ? missing(q).length
                                    ? `Needs ${missing(q).join(', ')}`
                                    : `Opens at level ${q.level}`
                                  : q.kind === 'new'
                                    ? 'Adds a new quest'
                                    : undefined
                              }
                            >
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
            {levelBar && (
              <>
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
                    style={{
                      '--fill': `${(((level ?? MAX_LEVEL) - 1) / (MAX_LEVEL - 1)) * 100}%`,
                    }}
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
              </>
            )}
            <div className="jhints">
              <button type="button" className="jhint" aria-pressed={hideMinor} onClick={() => setHideMinor((h) => !h)}>
                <Key>H</Key> {hideMinor ? 'Show minor' : 'Hide minor'}
              </button>
            </div>
          </div>
        </nav>

        <article className="jpage" id={quest.id} aria-labelledby={`${quest.id}-title`}>
          <button type="button" className="jpage__back" onClick={back}>
            <Icon name="arrow" size={14} className="jpage__back-i" /> All {(data.listTitle ?? 'Quests').toLowerCase()}
          </button>

          <div className="jpage__hints">
            {hasSpoilers && (
              <button type="button" className="jhint" aria-pressed={spoilers} onClick={() => setSpoilers((s) => !s)}>
                <Key>V</Key> {spoilers ? 'Hide spoilers' : 'Show spoilers'}
              </button>
            )}
            {quest.mod && <span className="jpage__mod">{quest.mod}</span>}
          </div>

          <header className="jpage__head">
            <span className="jpage__icon" aria-hidden="true">
              <Icon name={quest.group.icon} size={22} />
            </span>
            <div>
              <h2 id={`${quest.id}-title`} className="jpage__title">
                {quest.name}
              </h2>
              <p className="jpage__where">{[quest.place, quest.hold].filter((x, i) => x && !(i === 1 && quest.place?.includes(x))).join(', ')}</p>
            </div>
          </header>

          {quest.image && <img className="jpage__shot" src={url(quest.image)} alt="" loading="lazy" decoding="async" />}

          {(quest.level || quest.kind === 'new' || quest.needs?.length || quest.rec) && (
            <ul className="jpage__tags">
              {quest.level && (
                <li className={level != null && level < quest.level ? 'is-locked' : ''}>
                  {level != null && level < quest.level ? `Opens at level ${quest.level}, you are ${level}` : `Opens at level ${quest.level}`}
                </li>
              )}
              {quest.needs?.map((n) => (
                <li key={n} className={done ? (done.has(n) ? 'is-done' : 'is-locked') : ''}>
                  {done?.has(n) ? '✓ ' : ''}
                  {n}
                </li>
              ))}
              {quest.rec && <li className="is-rec">Level {quest.rec}+ suggested</li>}
              {quest.kind === 'new' && <li>Adds a new quest</li>}
            </ul>
          )}

          {quest.sum && (
            <div className="jpage__sum">
              <Md>{quest.sum}</Md>
            </div>
          )}

          {quest.start && (
            <section className="jpage__start">
              <h3 className="jpage__h">{quest.startTitle ?? 'How to start'}</h3>
              <Md>{quest.start}</Md>
            </section>
          )}

          {hasSpoilers &&
            (spoilers ? (
              <div className="jpage__spoilers">
                {quest.steps?.length > 0 && (
                  <section className="jobj">
                    <h3 className="jpage__h">
                      <Icon name="down" size={14} /> Objectives
                      {quest.stepsTitle && <span className="jobj__sub">{quest.stepsTitle}</span>}
                    </h3>
                    <ol className="jobj__list">
                      {quest.steps.map((s, i) => {
                        const key = `${quest.id}:${i}`;
                        const done = ticked.has(key);
                        return (
                          <li key={key}>
                            <button type="button" className={`jobj__step${done ? ' is-done' : ''}`} aria-pressed={done} onClick={() => tick(key)}>
                              <span className="jobj__box" aria-hidden="true">
                                {done ? (
                                  <svg viewBox="0 0 16 16">
                                    <path d="M2.5 8.5l3.5 3.5 7.5-8" />
                                  </svg>
                                ) : null}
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

/** Creation Club's board: every Creation as a tile, filtered by status or by name. */
function Board({ board, pick }) {
  const [status, setStatus] = useState('all');
  const [find, setFind] = useState('');
  const label = Object.fromEntries(board.statuses.map((s) => [s.id, s.label]));
  const count = (id) => board.items.filter((it) => it.status === id).length;
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = board.items.filter(
    (it) => (status === 'all' || it.status === status) && words.every((w) => `${it.name} ${it.kind} ${it.t}`.toLowerCase().includes(w)),
  );
  const about = board.statuses.find((s) => s.id === status);
  return (
    <section className="ccboard" aria-labelledby={board.id}>
      <h2 id={board.id} className="ccboard__title">
        {board.title}
      </h2>
      {board.lead && (
        <div className="ccboard__lead">
          <Md>{board.lead}</Md>
        </div>
      )}
      <div className="ccboard__bar">
        <div className="ccboard__filters" role="group" aria-label="Show Creations by what LoreRim does to them">
          <button type="button" aria-pressed={status === 'all'} onClick={() => setStatus('all')}>
            All <span>{board.items.length}</span>
          </button>
          {board.statuses.map((s) => (
            <button key={s.id} type="button" className={`ccstat--${s.id}`} aria-pressed={status === s.id} onClick={() => setStatus(s.id)}>
              {s.label} <span>{count(s.id)}</span>
            </button>
          ))}
        </div>
        <label className="ccboard__find">
          <Icon name="search" size={16} />
          <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a Creation" aria-label="Find a Creation" />
        </label>
      </div>
      {about?.t && <p className="ccboard__about">{about.t}</p>}
      <ul className="ccboard__grid">
        {shown.map((it) => (
          <li key={it.id} id={it.id} className={`cctile ccstat--${it.status}`}>
            <p className="cctile__meta">
              <span className="cctile__status">{label[it.status]}</span>
              <span className="cctile__kind">{it.kind}</span>
            </p>
            <h3 className="cctile__name">{it.name}</h3>
            <p className="cctile__t">
              <Inline>{it.t}</Inline>
            </p>
            {it.entry && (
              <button type="button" className="cctile__go" onClick={() => pick(it.entry)}>
                Read more <Icon name="arrow" size={14} />
              </button>
            )}
            {it.home && (
              <a className="cctile__go" href={url(it.home)}>
                In Player Homes <Icon name="arrow" size={14} />
              </a>
            )}
          </li>
        ))}
      </ul>
      {!shown.length && <p className="ccboard__none">No Creation matches.</p>}
    </section>
  );
}

/** New Quests' map: a pin where each quest starts (`at` and `map` on the quest, `extra` for more places), each opening its quest. */
function StartMap({ map, quests }) {
  const [mapId, setMapId] = useState(map.maps[0].id);
  // Activities with many places (Ascend's peaks, Leaps of Faith's jumps) are off until their switch is on.
  const [extras, setExtras] = useState(() => new Set());
  const many = quests.filter((q) => q.extra?.length);
  const items = quests.flatMap((q) => [
    ...(q.at ? [{ id: q.id, name: q.name, at: q.at, map: q.map ?? map.maps[0].id, quest: q, how: q.startPlace }] : []),
    ...(extras.has(q.id) ? q.extra : []).map((x, i) => ({
      id: `${q.id}-${i + 1}`,
      name: x.name,
      at: x.at,
      map: x.map ?? map.maps[0].id,
      quest: q,
      how: `One of the places for ${q.name}.`,
    })),
  ]);
  const open = (id) => {
    if (decodeURIComponent(location.hash.slice(1)) === id) document.querySelector('.journal__frame')?.scrollIntoView({ block: 'start', behavior: motion() });
    else location.hash = id;
  };
  return (
    <section className="jmap" aria-labelledby="start-map">
      <h2 id="start-map" className="jfilter__title">
        {map.title}
      </h2>
      <div className="jmap__bar">
        {map.maps.length > 1 && (
          <div className="loot__filters" role="group" aria-label="Map">
            {map.maps.map((m) => (
              <button key={m.id} type="button" aria-pressed={m.id === mapId} onClick={() => setMapId(m.id)}>
                {m.label ?? m.id}
              </button>
            ))}
          </div>
        )}
        {many.length > 0 && (
          <div className="jfilter__needs jmap__extras" role="group" aria-label="Show more places">
            {many.map((q) => (
              <button
                key={q.id}
                type="button"
                aria-pressed={extras.has(q.id)}
                onClick={() =>
                  setExtras((e) => {
                    const n = new Set(e);
                    n.has(q.id) ? n.delete(q.id) : n.add(q.id);
                    return n;
                  })
                }
              >
                <span className="jfilter__box" aria-hidden="true" />
                {q.extraLabel ?? q.name} <span className="jmap__n">{q.extra.length}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <MapView
        maps={map.maps}
        mapId={mapId}
        setMapId={setMapId}
        hint={map.hint}
        categories={[{ title: map.title, items }]}
        match={() => true}
        card={(it) => (
          <div className="atlas__pin">
            <p className="atlas__kicker">{it.quest.group.title}</p>
            <h4>{it.quest.name}</h4>
            {it.how && <p>{it.how}</p>}
            <button type="button" className="atlas__open" onClick={() => open(it.quest.id)}>
              Open in the journal <Icon name="arrow" size={16} />
            </button>
          </div>
        )}
      />
    </section>
  );
}
