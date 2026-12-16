import { useEffect, useMemo, useRef, useState } from 'react';
import { url } from '../config.js';
import Icon from './Icons.jsx';
import { Row, rowText } from './Browser.jsx';

/**
 * The Followers roster, laid out like the game's inventory menu: a list of names down the left, grouped
 * by section and filtered by the toggles above it, and the chosen follower in a pinned panel beside it
 * (large picture, then the card's rows). Used instead of the cards when the data has `roster: true`.
 * The data's `paths` become the group switch (All, Vanilla, Modded…); `#<id>` in the address picks a
 * follower, `#<path id>` a group.
 */

// Each Role tag sorted into a class for the filter; anything not listed is Other, no Role at all a Pet.
const CLASSES = {
  Warrior: ['Warrior', 'Greatsword warrior', 'Brawler', 'Elven knight', 'Warrior shaman'],
  Archer: ['Archer'],
  Mage: ['Mage', 'Conjurer', 'Vampire mage', 'Hagraven', 'Healer'],
  Spellsword: ['Spellsword', 'Battlemage', 'Snow Elf spellsword'],
  Stealth: ['Assassin', 'Thief', 'Nightblade', 'Bounty hunter'],
};
const classOf = (role) => (role ? (Object.keys(CLASSES).find((k) => CLASSES[k].includes(role)) ?? 'Other') : 'Pet');

const FLAGS = [
  { id: 'marry', label: 'Can marry', test: (f) => f.tags.Marriage },
  { id: 'quests', label: 'Has quests', test: (f) => (f.tags.Quests && f.tags.Quests !== 'Unlocked by a quest') || f.tags.Romance },
  { id: 'dialogue', label: 'Expanded dialogue', test: (f) => f.tags.Dialogue || f.tags.Quests },
  { id: 'essential', label: 'Essential', test: (f) => f.tags.Essential },
];

const SORTS = [
  { id: 'group', label: 'By section' },
  { id: 'name', label: 'A–Z' },
  { id: 'level', label: 'Level' },
];

/** Every follower once, with what the filters and the list need pulled out of its tags. */
function flatten(data) {
  return data.categories.flatMap((c) =>
    c.items.map((it) => {
      const tags = Object.fromEntries((it.rows.find((r) => r.c === 'tags')?.items ?? []).map((x) => [x.k, x.t]));
      const lv = tags.Level ?? '';
      return {
        item: it,
        cat: c,
        path: data.paths?.find((p) => p.categories.includes(c.id))?.id,
        tags,
        cls: classOf(tags.Role),
        // "Level 25" → 25; "Levels with you, 10–100" → 10 (sorted by where they start), shown as "10+".
        level: Number(lv.match(/\d+/)?.[0] ?? 0),
        levelText: /with you/.test(lv) ? `${lv.match(/\d+/)?.[0] ?? '1'}+` : (lv.match(/\d+/)?.[0] ?? '—'),
        search: rowText(it).toLowerCase(),
      };
    })
  );
}

const hashId = () => decodeURIComponent(location.hash.slice(1));

export default function Roster({ data }) {
  const all = useMemo(() => flatten(data), [data]);
  const [group, setGroup] = useState(() => {
    const id = hashId();
    return data.paths?.some((p) => p.id === id) ? id : 'all';
  });
  const [cls, setCls] = useState(null);
  const [flags, setFlags] = useState([]);
  const [sort, setSort] = useState('group');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(() => all.find((f) => f.item.id === hashId())?.item.id ?? null);
  const list = useRef(null);
  const panel = useRef(null);

  // The address picks a follower (a nav search result, a shared link) or a group.
  useEffect(() => {
    const follow = () => {
      const id = hashId();
      if (data.paths?.some((p) => p.id === id)) return setGroup(id);
      if (all.some((f) => f.item.id === id)) setSel(id);
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, [all, data]);

  // Keep the chosen line in view inside the list (arriving on #cicero, or after a filter), without
  // scrolling the page.
  useEffect(() => {
    const box = list.current;
    const btn = box?.querySelector('.is-on');
    if (!box || !btn || box.scrollHeight <= box.clientHeight) return;
    const top = btn.offsetTop;
    if (top < box.scrollTop + 30 || top > box.scrollTop + box.clientHeight - 40) box.scrollTop = top - box.clientHeight / 3;
  }, [sel, group, cls, flags, sort, q]);

  const needle = q.trim().toLowerCase();
  const shown = all.filter(
    (f) =>
      (group === 'all' || f.path === group) &&
      (!cls || f.cls === cls) &&
      flags.every((id) => FLAGS.find((x) => x.id === id).test(f)) &&
      (!needle || f.search.includes(needle))
  );
  const sorted =
    sort === 'name'
      ? [...shown].sort((a, b) => a.item.name.localeCompare(b.item.name))
      : sort === 'level'
        ? [...shown].sort((a, b) => b.level - a.level || a.item.name.localeCompare(b.item.name))
        : shown;
  // In section order the list has a heading per section; sorted otherwise, one flat list.
  const groups =
    sort === 'group'
      ? data.categories.map((c) => ({ id: c.id, title: c.title, rows: sorted.filter((f) => f.cat === c) })).filter((g) => g.rows.length)
      : [{ id: 'all', title: null, rows: sorted }];

  // The chosen follower, or the first on show; a filter that hides the chosen one moves on to the first.
  const current = sorted.find((f) => f.item.id === sel) ?? sorted[0] ?? null;

  const pick = (id, { scroll = false } = {}) => {
    setSel(id);
    history.replaceState(null, '', `#${id}`);
    // On phones the panel sits above the list: bring it up to see who was chosen.
    if (scroll && matchMedia('(max-width: 900px)').matches) panel.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  // Up and down move through the list, like the game's menus.
  const onKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const i = sorted.indexOf(current);
    const next = sorted[Math.min(sorted.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (!next) return;
    pick(next.item.id);
    list.current?.querySelector(`[data-id="${next.item.id}"]`)?.focus();
  };

  const counts = Object.fromEntries(
    ['all', ...(data.paths ?? []).map((p) => p.id)].map((g) => [g, g === 'all' ? all.length : all.filter((f) => f.path === g).length])
  );
  const classes = [...new Set(all.filter((f) => group === 'all' || f.path === group).map((f) => f.cls))];
  const order = [...Object.keys(CLASSES), 'Other', 'Pet'];
  classes.sort((a, b) => order.indexOf(a) - order.indexOf(b));

  const toggle = (id) => setFlags((fs) => (fs.includes(id) ? fs.filter((x) => x !== id) : [...fs, id]));

  return (
    <div className="roster">
      <div className="roster__groups" role="group" aria-label="Show">
        {[{ id: 'all', title: 'All' }, ...(data.paths ?? [])].map((p) => (
          <button
            type="button"
            key={p.id}
            aria-pressed={group === p.id}
            onClick={() => {
              setGroup(p.id);
              setCls(null);
              history.replaceState(null, '', p.id === 'all' ? location.pathname : `#${p.id}`);
            }}
          >
            {p.title}
            <small>{counts[p.id]}</small>
          </button>
        ))}
      </div>

      <div className="roster__filters">
        <label className="roster__search">
          <Icon name="search" size={16} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, place, quest…" aria-label="Filter followers" />
        </label>
        <div className="roster__chips" role="group" aria-label="Class">
          {classes.map((c) => (
            <button type="button" key={c} aria-pressed={cls === c} onClick={() => setCls(cls === c ? null : c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="roster__chips" role="group" aria-label="Only">
          {FLAGS.map((f) => (
            <button type="button" key={f.id} aria-pressed={flags.includes(f.id)} onClick={() => toggle(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="roster__body">
        <div className="roster__side">
          <div className="roster__listhead">
            <span>
              {shown.length} {shown.length === 1 ? 'follower' : 'followers'}
            </span>
            <span className="roster__sort" role="group" aria-label="Sort">
              {SORTS.map((s) => (
                <button type="button" key={s.id} aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>
                  {s.label}
                </button>
              ))}
            </span>
          </div>
          <div className="roster__list" ref={list} onKeyDown={onKey}>
            {groups.map((g) => (
              <section key={g.id}>
                {g.title && <h2 className="roster__cat">{g.title}</h2>}
                <ul>
                  {g.rows.map((f) => (
                    <li key={f.item.id}>
                      <button
                        type="button"
                        data-id={f.item.id}
                        className={f === current ? 'is-on' : undefined}
                        aria-current={f === current ? 'true' : undefined}
                        onClick={() => pick(f.item.id, { scroll: true })}
                      >
                        <span className="roster__name">{f.item.name}</span>
                        <span className="roster__role">{f.tags.Role ?? f.tags.From ?? 'Pet'}</span>
                        <span className="roster__lv" title={f.tags.Level}>
                          {f.levelText}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {shown.length === 0 && <p className="roster__none">No follower matches these filters.</p>}
          </div>
        </div>

        <div className="roster__panel" ref={panel} aria-live="polite">
          {current && <Detail f={current} key={current.item.id} />}
        </div>
      </div>
    </div>
  );
}

/** The chosen follower: the picture large on the left of the panel, the rest of the card beside it. */
function Detail({ f }) {
  const { item, cat } = f;
  const pic = item.rows.find((r) => r.c === 'figure');
  const tags = item.rows.find((r) => r.c === 'tags');
  const raw = item.rows.find((r) => r.c === 'text');
  // A "[Full profile](...)" link in the text (Serana, the modded followers) becomes a button at the
  // foot of the panel instead.
  const full = raw?.t.match(/\s*\[Full profile\]\(([^)\s]+)\)/);
  const text = full ? { ...raw, t: raw.t.replace(full[0], '') } : raw;
  const where = item.rows.find((r) => r.c === 'where');
  const rest = item.rows.filter((r) => ![pic, tags, raw, where].includes(r));
  return (
    <article className="roster__detail" id={item.id}>
      <div className="roster__stage">{pic && <img src={url(pic.src)} alt={pic.alt} decoding="async" />}</div>
      <div className="roster__info">
        <p className="roster__kicker">{cat.title}</p>
        <h3>{item.name}</h3>
        {tags && <Row row={tags} />}
        {text && (
          <div className="roster__lead">
            <Row row={text} />
          </div>
        )}
        <dl className="roster__facts">
          {where && (
            <div>
              <dt>Where</dt>
              <dd>
                <Row row={where} />
              </dd>
            </div>
          )}
        </dl>
        {rest.map((r, i) => (
          <Row row={r} key={i} />
        ))}
        {full && (
          <a className="btn roster__more" href={url(full[1])}>
            Full profile <Icon name="arrow" size={16} />
          </a>
        )}
      </div>
    </article>
  );
}
