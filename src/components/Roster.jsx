import { useEffect, useMemo, useRef, useState } from 'react';
import { url } from '../config.js';
import Icon from './Icons.jsx';
import { Row, rowText } from './Browser.jsx';

/**
 * A card guide laid out like the game's inventory menu: a list of names down the left, grouped by
 * section and narrowed by the filters above it, and the chosen entry in a pinned panel beside it (its
 * picture large, then the card's rows). Used instead of the cards when the data has `roster: '<kind>'`,
 * a key of ROSTERS below, which says what the groups, filter chips, list lines and sorts are for that
 * guide. `#<id>` in the address picks an entry, `#<group id>` a group.
 */

const tagsOf = (it) => Object.fromEntries((it.rows.find((r) => r.c === 'tags')?.items ?? []).map((x) => [x.k, x.t]));
const byName = (a, b) => a.item.name.localeCompare(b.item.name);

// ---- Followers ----

// Each Role tag sorted into a class for the filter; anything not listed is Other, no Role at all a Pet.
const CLASSES = {
  Warrior: ['Warrior', 'Greatsword warrior', 'Brawler', 'Elven knight', 'Warrior shaman'],
  Archer: ['Archer'],
  Mage: ['Mage', 'Conjurer', 'Vampire mage', 'Hagraven', 'Healer'],
  Spellsword: ['Spellsword', 'Battlemage', 'Snow Elf spellsword'],
  Stealth: ['Assassin', 'Thief', 'Nightblade', 'Bounty hunter'],
};
const classOf = (role) => (role ? (Object.keys(CLASSES).find((k) => CLASSES[k].includes(role)) ?? 'Other') : 'Pet');

// A From tag that means the base game or one of its DLCs.
const VANILLA_FROM = ['Vanilla', 'Dawnguard', 'Dragonborn', 'Hearthfire'];

const followers = {
  noun: ['follower', 'followers'],
  placeholder: 'Name, place, quest…',
  // No group switch: the list is headed by the sections, and Vanilla is a toggle.
  groups: () => [],
  facts: (it, cat, data) => {
    const tags = tagsOf(it);
    const lv = tags.Level ?? '';
    const n = lv.match(/\d+/)?.[0];
    return {
      tags,
      cls: classOf(tags.Role),
      // From the base game or a DLC: in one of the sections of the data's Vanilla path, in a section
      // marked `"vanilla": true` (a base-game faction), or a pet whose From tag says so (Meeko, the
      // Dawnguard dogs). `"vanilla": false` on a follower overrides it (one a mod adds to a faction).
      vanilla: it.vanilla ?? (cat.vanilla || !!data.paths?.find((p) => p.id === 'vanilla')?.categories.includes(cat.id) || VANILLA_FROM.includes(tags.From)),
      // "Level 25" → 25; "Levels with you, 10–100" → 10 (sorted by where they start), shown as "10+".
      level: Number(n ?? 0),
      line: {
        sub: tags.Role ?? tags.From ?? 'Pet',
        value: /with you/.test(lv) ? `${n ?? '1'}+` : (n ?? '—'),
        title: lv,
      },
    };
  },
  filters: [
    // One class at a time, so a dropdown (`one`): its choices are the classes in the group on show.
    {
      label: 'Class',
      one: true,
      all: 'All classes',
      chips: (all) =>
        [...Object.keys(CLASSES), 'Other', 'Pet'].filter((c) => all.some((f) => f.cls === c)).map((c) => ({ id: c, label: c, test: (f) => f.cls === c })),
    },
    {
      label: 'Only',
      chips: () => [
        { id: 'vanilla', label: 'Vanilla', test: (f) => f.vanilla },
        { id: 'marry', label: 'Can marry', test: (f) => f.tags.Marriage },
        {
          id: 'quests',
          label: 'Has quests',
          test: (f) => (f.tags.Quests && f.tags.Quests !== 'Unlocked by a quest') || f.tags.Romance,
        },
        {
          id: 'dialogue',
          label: 'Expanded dialogue',
          test: (f) => f.tags.Dialogue || f.tags.Quests,
        },
        { id: 'essential', label: 'Essential', test: (f) => f.tags.Essential },
      ],
    },
  ],
  sorts: [
    { id: 'name', label: 'A–Z', cmp: byName },
    {
      id: 'level',
      label: 'Level',
      cmp: (a, b) => b.level - a.level || byName(a, b),
    },
  ],
};

// ---- Food ----

// What a dish does, read from the wording of its effect lines (the game's own descriptions).
const EFFECTS = [
  ['health', 'Health', /\bhealth (increases|regenerates|recovers)/],
  ['magicka', 'Magicka', /\bmagicka (increases|regenerates|recovers)/],
  ['stamina', 'Stamina', /\bstamina (increases|regenerates|recovers)|restores [\d.]+ stamina/],
  ['carry', 'Carry weight', /carrying capacity/],
  ['armor', 'Armor', /armor rating/],
  ['damage', 'Weapon damage', /deal \d+% more damage/],
  ['fire', 'Resist fire', /fire deals \d+% less/],
  ['frost', 'Resist frost', /frost deals \d+% less/],
  ['shock', 'Resist shock', /shock deals \d+% less/],
  ['poison', 'Resist poison', /poison deals \d+% less/],
  ['magic', 'Resist magic', /\bmagic deals \d+% less/],
  ['disease', 'Resist disease', /contract dis|cures all diseases/],
  ['water', 'Waterbreathing', /breathe underwater/],
];
// The rows that hold a dish's effects (not its hunger and stamina restored on eating, nor its recipe).
const EFFECT_ROWS = ['fx', 'note', 'penalty'];

const food = {
  noun: ['dish', 'dishes'],
  placeholder: 'Dish, ingredient, effect…',
  // No group switch: the list is already headed by the sections.
  groups: () => [],
  facts: (it) => {
    const fx = it.rows
      .filter((r) => EFFECT_ROWS.includes(r.c))
      .flatMap((r) => [r.t, ...(r.items ?? [])])
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    const effects = EFFECTS.filter(([, , re]) => re.test(fx)).map(([id]) => id);
    if (it.rows.some((r) => r.c === 'warmth')) effects.push('warmth');
    const stats = it.rows.find((r) => r.c === 'stats')?.items ?? [];
    const hunger = Number(stats.find((s) => s.k === 'h')?.t.match(/[\d.]+/)?.[0] ?? 0);
    // In the list line, a resistance is just its element ("Fire").
    const label = (id) => (EFFECTS.find((e) => e[0] === id)?.[1] ?? 'Warmth').replace(/^Resist (\w)/, (_, c) => c.toUpperCase());
    return {
      effects,
      hunger,
      heatable: it.badge === 'Heatable',
      line: {
        sub: effects.map(label).join(', ') || '—',
        value: hunger || '—',
        title: hunger ? `${hunger} hunger` : 'No hunger restored',
      },
    };
  },
  filters: [
    {
      label: 'Effect',
      chips: () => [
        ...[...EFFECTS.map(([id, label]) => ({ id, label })), { id: 'warmth', label: 'Warmth' }].map((c) => ({ ...c, test: (f) => f.effects.includes(c.id) })),
        { id: 'heat', label: 'Heatable', test: (f) => f.heatable },
      ],
    },
  ],
  // The number at the end of a line is the hunger a dish restores.
  sorts: [
    { id: 'name', label: 'A–Z', cmp: byName },
    {
      id: 'hunger',
      label: 'Hunger',
      cmp: (a, b) => b.hunger - a.hunger || byName(a, b),
    },
  ],
};

const ROSTERS = { followers, food };

/** Every entry once, with what the filters and the list need. */
function flatten(data, cfg, groups) {
  return data.categories.flatMap((c) =>
    c.items.map((it) => ({
      item: it,
      cat: c,
      group: groups.find((g) => g.cats.includes(c.id))?.id,
      search: rowText(it).toLowerCase(),
      ...cfg.facts(it, c, data),
    })),
  );
}

const hashId = () => decodeURIComponent(location.hash.slice(1));

export default function Roster({ data }) {
  const cfg = ROSTERS[data.roster];
  const groupList = useMemo(() => cfg.groups(data), [cfg, data]);
  const all = useMemo(() => flatten(data, cfg, groupList), [data, cfg, groupList]);
  const [group, setGroup] = useState(() => (groupList.some((g) => g.id === hashId()) ? hashId() : 'all'));
  const [on, setOn] = useState([]); // the chips switched on, as "<row label>:<chip id>"
  const [sort, setSort] = useState('group');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(() => all.find((f) => f.item.id === hashId())?.item.id ?? null);
  const list = useRef(null);
  const panel = useRef(null);
  const body = useRef(null);

  // The list is exactly as tall as the panel beside it, whatever the panel holds (--panel-h, read by
  // the CSS on wide screens; on phones the list sits under the panel at its full length).
  useEffect(() => {
    const el = panel.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => body.current?.style.setProperty('--panel-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [one, many] = cfg.noun;

  // The address picks an entry (a nav search result, a shared link) or a group.
  useEffect(() => {
    const follow = () => {
      const id = hashId();
      if (groupList.some((g) => g.id === id)) return setGroup(id);
      if (all.some((f) => f.item.id === id)) setSel(id);
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, [all, groupList]);

  const inGroup = all.filter((f) => group === 'all' || f.group === group);
  const rows = cfg.filters.map((r) => ({ ...r, chips: r.chips(inGroup) }));
  const needle = q.trim().toLowerCase();
  // A row marked `one` (a dropdown) has at most one choice on; in a row of chips, every chip on must match.
  const shown = inGroup.filter(
    (f) =>
      rows.every((r) => {
        const live = r.chips.filter((c) => on.includes(`${r.label}:${c.id}`));
        return !live.length || live.every((c) => c.test(f));
      }) &&
      (!needle || f.search.includes(needle)),
  );
  const cmp = cfg.sorts.find((s) => s.id === sort)?.cmp;
  const sorted = cmp ? [...shown].sort(cmp) : shown;
  // In section order the list has a heading per section; sorted otherwise, one flat list.
  const sections = cmp
    ? [{ id: 'all', title: null, rows: sorted }]
    : data.categories
        .map((c) => ({
          id: c.id,
          title: c.title,
          rows: sorted.filter((f) => f.cat === c),
        }))
        .filter((g) => g.rows.length);

  // The chosen entry, or the first on show; a filter that hides the chosen one moves on to the first.
  const current = sorted.find((f) => f.item.id === sel) ?? sorted[0] ?? null;

  // Keep the chosen line in view inside the list (arriving on #cicero, or after a filter), without
  // scrolling the page.
  useEffect(() => {
    const box = list.current;
    const btn = box?.querySelector('.is-on');
    if (!box || !btn || box.scrollHeight <= box.clientHeight) return;
    const top = btn.offsetTop;
    if (top < box.scrollTop + 30 || top > box.scrollTop + box.clientHeight - 40) box.scrollTop = top - box.clientHeight / 3;
  }, [current, sort, group]);

  const pick = (id, { scroll = false } = {}) => {
    setSel(id);
    history.replaceState(null, '', `#${id}`);
    // On phones the panel sits above the list: bring it up to see what was chosen.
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

  const toggle = (r, c) => {
    const key = `${r.label}:${c.id}`;
    setOn((xs) => (xs.includes(key) ? xs.filter((x) => x !== key) : [...xs, key]));
  };

  return (
    <div className="roster">
      {groupList.length > 0 && (
        <div className="roster__groups" role="group" aria-label="Show">
          {[{ id: 'all', title: 'All' }, ...groupList].map((g) => (
            <button
              type="button"
              key={g.id}
              aria-pressed={group === g.id}
              onClick={() => {
                setGroup(g.id);
                history.replaceState(null, '', g.id === 'all' ? location.pathname : `#${g.id}`);
              }}
            >
              {g.title}
              <small>{g.id === 'all' ? all.length : all.filter((f) => f.group === g.id).length}</small>
            </button>
          ))}
        </div>
      )}

      {/* The search and the dropdowns on one line, then a line per row of chips. */}
      <div className="roster__filters">
        <div className="roster__line">
          <label className="roster__search">
            <Icon name="search" size={16} />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={cfg.placeholder} aria-label={`Filter ${many}`} />
          </label>
          {rows
            .filter((r) => r.one)
            .map((r) => (
              <label className={`roster__select${r.chips.some((c) => on.includes(`${r.label}:${c.id}`)) ? ' is-set' : ''}`} key={r.label}>
                <span className="sr-only">{r.label}</span>
                <select
                  value={r.chips.find((c) => on.includes(`${r.label}:${c.id}`))?.id ?? ''}
                  onChange={(e) =>
                    setOn((xs) => [...xs.filter((x) => !x.startsWith(`${r.label}:`)), ...(e.target.value ? [`${r.label}:${e.target.value}`] : [])])
                  }
                >
                  <option value="">{r.all}</option>
                  {r.chips.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <Icon name="down" size={15} />
              </label>
            ))}
        </div>
        {rows
          .filter((r) => !r.one)
          .map((r, i, chipRows) => (
            <div className="roster__chips" role="group" aria-label={r.label} key={r.label}>
              {r.chips.map((c) => (
                <button type="button" key={c.id} aria-pressed={on.includes(`${r.label}:${c.id}`)} onClick={() => toggle(r, c)}>
                  {c.label}
                </button>
              ))}
              {i === chipRows.length - 1 && on.length > 0 && (
                <button type="button" className="roster__clear" onClick={() => setOn([])}>
                  Clear
                </button>
              )}
            </div>
          ))}
      </div>

      <div className="roster__body" ref={body}>
        <div className="roster__side">
          <div className="roster__listhead">
            <span>
              {shown.length} {shown.length === 1 ? one : many}
            </span>
            <span className="roster__sort" role="group" aria-label="Sort">
              {[{ id: 'group', label: 'By section' }, ...cfg.sorts].map((s) => (
                <button type="button" key={s.id} aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>
                  {s.label}
                </button>
              ))}
            </span>
          </div>
          <div className="roster__list" ref={list} onKeyDown={onKey}>
            {sections.map((g) => (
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
                        <span className="roster__role">{f.line.sub}</span>
                        <span className="roster__lv" title={f.line.title}>
                          {f.line.value}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {shown.length === 0 && <p className="roster__none">No {one} matches these filters.</p>}
          </div>
        </div>

        <div className="roster__panel" ref={panel} aria-live="polite">
          {current && <Detail f={current} key={current.item.id} />}
        </div>
      </div>
    </div>
  );
}

// Rows given a small heading over them in the panel.
const HEADS = { where: 'Where', ing: 'Recipe', alts: 'Recipes' };

/** The chosen entry: the picture large on the left of the panel, the card's rows beside it, in order. */
function Detail({ f }) {
  const { item, cat } = f;
  const pic = item.rows.find((r) => r.c === 'figure');
  // A "[Full profile](...)" link in the text (Serana, the modded followers) becomes a button at the
  // foot of the panel instead.
  let full = null;
  const rows = item.rows
    .filter((r) => r !== pic)
    .map((r) => {
      const m = r.c === 'text' && r.t.match(/\s*\[Full profile\]\(([^)\s]+)\)/);
      if (!m) return r;
      full = m[1];
      return { ...r, t: r.t.replace(m[0], '') };
    });
  return (
    <article className="roster__detail" id={item.id}>
      <div className="roster__stage">{pic && <img src={url(pic.src)} alt={pic.alt} decoding="async" />}</div>
      <div className="roster__info">
        <p className="roster__kicker">{cat.title}</p>
        <h3>{item.name}</h3>
        {item.badge && <p className="roster__badge">{item.badge}</p>}
        {rows.map((r, i) =>
          r.c === 'text' ? (
            <div className="roster__lead" key={i}>
              <Row row={r} />
            </div>
          ) : HEADS[r.c] ? (
            <div className="roster__fact" key={i}>
              <p className="roster__head">{HEADS[r.c]}</p>
              <Row row={r} />
            </div>
          ) : (
            <Row row={r} key={i} />
          ),
        )}
        {full && (
          <a className="btn roster__more" href={url(full)}>
            Full profile <Icon name="arrow" size={16} />
          </a>
        )}
      </div>
    </article>
  );
}
