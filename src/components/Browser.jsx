import { Fragment, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { url } from '../config.js';
import Icon from './Icons.jsx';
import PerkTree from './PerkTree.jsx';
import Gallery from './Gallery.jsx';
import MapView from './MapView.jsx';
import StartPicker from './StartPicker.jsx';
import { headings, slugify } from './Md.jsx';

/** **bold**, *italic*, `code` and [links](/site/path/) inside a data string. */
export function Inline({ children }) {
  return children.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/).map((part, i) =>
    part.startsWith('`') ? (
      <code key={i}>{part.slice(1, -1)}</code>
    ) : part.startsWith('[') ? (
      <a key={i} href={part.match(/\(([^)]+)\)$/)[1].replace(/^\/.*/, (p) => url(p))}>
        {part.slice(1, part.indexOf(']'))}
      </a>
    ) : part.startsWith('**') ? (
      <b key={i}>{part.slice(2, -2)}</b>
    ) : part.startsWith('*') ? (
      <em key={i}>{part.slice(1, -1)}</em>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );
}

const TRAINER_RANKS = [
  [90, 'Master'],
  [75, 'Expert'],
  [0, 'Journeyman'],
];

/** A small picture beside a card's title that opens full size in the site's lightbox (Gallery.jsx). */
function Thumb({ src, alt, className = 'bcard__thumb', size = { width: 800, height: 550 } }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    const d = dialog.current;
    if (open && d && !d.open) d.showModal();
  }, [open]);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-label={`View ${alt} larger`}>
        <img src={url(src)} alt={alt} loading="lazy" decoding="async" {...size} />
      </button>
      {open && (
        <dialog
          className="lightbox"
          ref={dialog}
          aria-label={alt}
          onClose={() => setOpen(false)}
          onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        >
          <img src={url(src)} alt={alt} decoding="async" />
          <div className="lightbox__bar">
            <span>{alt}</span>
            <button onClick={() => dialog.current?.close()} aria-label="Close" autoFocus>
              <Icon name="close" size={18} />
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}

/** A trait's benefits and costs, in the order its text gives them; a benefit's costly tail in red. */
function Tradeoff({ row }) {
  const block = (k, title, list) =>
    list.length > 0 && (
      <div className={`tradeoff__block tradeoff__block--${k}`} key={k}>
        <p className="tradeoff__k">{title}</p>
        <ul>
          {list.map((x) => (
            <li key={x.t}>
              <Inline>{x.t}</Inline>
              {x.turn && (
                <>
                  {' '}
                  <span className="tradeoff__turn">
                    <Inline>{x.turn}</Inline>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  const gain = block('gain', row.gainTitle || 'Benefit', row.gains);
  const cost = block('cost', row.costTitle || 'Cost', row.costs);
  return (
    <div className="bcard__tradeoff">
      {row.notes.map((n) => (
        <p className="tradeoff__note" key={n.t}>
          <Inline>{n.t}</Inline>
        </p>
      ))}
      {row.costFirst ? [cost, gain] : [gain, cost]}
    </div>
  );
}

/** Several states side by side (the vampire stages): a column each, a row per effect, with a bar for its size. */
function Stages({ row }) {
  return (
    <div className="stages" tabIndex={0} role="region" aria-label="Stages compared">
      <table>
        <thead>
          <tr>
            <td />
            {row.cols.map((c, i) => (
              <th scope="col" key={c.name} title={c.title} style={{ '--step': (i + 1) / row.cols.length }}>
                <span className="stages__name">{c.name}</span>
                <span className="stages__sub">{c.sub}</span>
                <i className="stages__hunger" aria-hidden="true" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {row.rows.map((r) => (
            <tr key={r.k} className={r.down ? 'is-down' : undefined}>
              <th scope="row">{r.k}</th>
              {r.cells.map((c, i) =>
                c ? (
                  <td key={i}>
                    <b>{c.v}</b>
                    <i className="stages__bar" style={{ '--fill': `${c.pct}%` }} aria-hidden="true" />
                  </td>
                ) : (
                  <td key={i} className="is-none">
                    —
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A track of soul counts (the phylactery): a meter with a mark at each power, then the powers in order. */
function Souls({ row }) {
  return (
    <div className="souls">
      <div className="souls__meter" aria-hidden="true">
        {row.items.map((x) => (
          <a key={x.id} href={`#${x.id}`} className="souls__mark" style={{ '--at': `${(x.n / row.max) * 100}%` }} title={`${x.name}: ${x.n}`} tabIndex={-1}>
            <span>{x.n}</span>
          </a>
        ))}
      </div>
      <ol className="souls__list">
        {row.items.map((x) => (
          <li key={x.id} id={x.id}>
            <span className="souls__n">
              <b>{x.n}</b>
              {x.n === 1 ? 'soul' : 'souls'}
            </span>
            <div className="souls__body">
              <h4>{x.name}</h4>
              {x.flavour && <p className="souls__flavour">{x.flavour}</p>}
              <ul>
                {x.effects.map((t) => (
                  <li key={t}>
                    <Inline>{t}</Inline>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** One line of a card. `c` is the kind of line, as written in the data file. */
export function Row({ row, picked }) {
  switch (row.c) {
    case 'stats':
      return (
        <p className="bcard__stats">
          {row.items.map((s) => (
            <span className={`stat stat--${s.k}`} key={s.k}>
              <Inline>{s.t}</Inline>
            </span>
          ))}
        </p>
      );
    case 'meters':
      // Health, Magicka and Stamina as the in-game meters (filled from the middle out), each with
      // its regeneration as a thinner meter underneath. `pct` is against the best of the list.
      return (
        <div className="bcard__meters">
          {row.items.map((m) => (
            <div className={`meter meter--${m.k}`} key={m.k}>
              <p className="meter__head">
                <span>{m.label}</span>
                <b>{m.v}</b>
              </p>
              <span className="meter__bar" style={{ '--fill': `${m.pct}%` }} />
              <span className="meter__bar meter__bar--regen" style={{ '--fill': `${m.regenPct}%` }} />
              <p className="meter__regen">
                <b>{m.regen}</b>/s regen
              </p>
            </div>
          ))}
        </div>
      );
    case 'figures':
      return (
        <dl className="bcard__figures">
          {row.items.map((a) => (
            <div key={a.k}>
              <dt>{a.k}</dt>
              <dd>{a.t}</dd>
            </div>
          ))}
        </dl>
      );
    case 'skilltree':
      // A small tree, folded away: one branch per skill group, a node per skill; the race's best
      // skill is lit, and named on the fold's title.
      return (
        <ul className="bcard__traits bcard__skills">
          <li>
            <details>
              <summary>
                <i className="trait__mark" />
                <span>{row.t}</span>
                {row.items
                  .filter((s) => s.major)
                  .map((s) => (
                    <small className="skilltree__best" key={s.skill}>
                      {s.skill} <b>{s.v}</b>
                    </small>
                  ))}
                <Icon name="down" size={15} />
              </summary>
              <div className="skilltree">
                {row.branches.map((b) => (
                  <div className="skilltree__branch" key={b.t}>
                    <span className="skilltree__group">{b.t}</span>
                    <ul>
                      {b.items.map((s) => (
                        <li className={s.major ? 'is-major' : undefined} key={s.skill}>
                          <span>{s.skill}</span>
                          <b>{s.v}</b>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </details>
          </li>
        </ul>
      );
    case 'stages':
      return <Stages row={row} />;
    case 'souls':
      return <Souls row={row} />;
    case 'statgrid':
      return (
        <ul className="statgrid">
          {row.items.map((x) => (
            <li key={x.k} className={x.down ? 'is-down' : undefined}>
              <b>{x.v}</b>
              <span>{x.k}</span>
            </li>
          ))}
        </ul>
      );
    case 'thumb':
      return <Thumb src={row.src} alt={row.alt} />;
    case 'tradeoff':
      return <Tradeoff row={row} />;
    case 'ranks':
      // A perk's ranks as rungs: what each needs, then what it does.
      return (
        <ol className="ladder ladder--ranks">
          {row.items.map((r) => (
            <li key={r.k}>
              <p className="ladder__head">
                <span className="ladder__k">{r.k}</span>
                {r.req.map((t) => (
                  <span className="ladder__req" key={t}>
                    {t}
                  </span>
                ))}
              </p>
              {r.flavour && (
                <p className="ladder__flavour">
                  <Inline>{r.flavour}</Inline>
                </p>
              )}
              {r.t && (
                <p>
                  <Inline>{r.t}</Inline>
                </p>
              )}
            </li>
          ))}
        </ol>
      );
    case 'tags':
      return (
        <p className="bcard__tags">
          {row.items.map((x) => (
            <span key={x.k} title={x.k}>
              {x.t}
            </span>
          ))}
        </p>
      );
    case 'effects':
      // One effect per line; drawbacks ('down') marked in red.
      return (
        <ul className="bcard__effects">
          {row.items.map((x) => (
            <li className={`effect effect--${x.k}`} key={x.t}>
              <Inline>{x.t}</Inline>
            </li>
          ))}
        </ul>
      );
    case 'epigraph':
      return (
        <blockquote className="bcard__epigraph">
          {row.items.map((t) => (
            <p key={t}>
              <Inline>{t}</Inline>
            </p>
          ))}
        </blockquote>
      );
    case 'chips':
      // Who can follow a deity: the ten races, lit if they can, gold if they start with it.
      return (
        <div className="bcard__chips">
          <p className="chips__head">
            <span>{row.k}</span>
            {row.key && <small>{row.key}</small>}
          </p>
          <ul className="chips">
            {row.items.map((x) => (
              <li className={[x.start ? 'is-start' : x.on ? 'is-on' : '', x.t === picked ? 'is-picked' : ''].join(' ').trim() || undefined} key={x.t}>
                {x.t}
              </li>
            ))}
          </ul>
          {row.also.map((t) => (
            <p className="chips__also" key={t}>
              <Inline>{t}</Inline>
            </p>
          ))}
        </div>
      );
    case 'ladder':
      // The stages of worship as rungs: the first shows, the rest fold out.
      return (
        <ol className="ladder">
          {row.items.map((s, i) =>
            i === 0 ? (
              <li key={s.k}>
                <span className="ladder__k">{s.k}</span>
                <p>
                  <Inline>{s.t}</Inline>
                </p>
              </li>
            ) : (
              <li key={s.k}>
                <details>
                  <summary>
                    <span className="ladder__k">{s.k}</span>
                    <Icon name="down" size={15} />
                  </summary>
                  <p>
                    <Inline>{s.t}</Inline>
                  </p>
                </details>
              </li>
            )
          )}
        </ol>
      );
    case 'tenets':
      return (
        <div className="bcard__tenets">
          <p className="chips__head">
            <span>{row.k}</span>
          </p>
          <ul>
            {row.items.map((x) => (
              <li className={`tenet tenet--${x.k}`} key={x.t}>
                {x.k === 'favour' ? (
                  <>
                    <small>Favours</small> <Inline>{x.t}</Inline>
                  </>
                ) : (
                  <Inline>{x.t}</Inline>
                )}
              </li>
            ))}
          </ul>
        </div>
      );
    case 'places':
      return (
        <ul className="bcard__traits bcard__places">
          <li>
            <details>
              <summary>
                <Icon name="pin" size={15} />
                <span>{row.k}</span>
                <small>{row.items.length}</small>
                <Icon name="down" size={15} />
              </summary>
              <ul>
                {row.items.map((t) => (
                  <li key={t}>
                    <Inline>{t}</Inline>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        </ul>
      );
    case 'traits':
      return (
        <ul className="bcard__traits">
          {row.items.map((x) =>
            x.name ? (
              <li key={x.name}>
                <details>
                  <summary>
                    <i className="trait__mark" />
                    <span>{x.name}</span>
                    <Icon name="down" size={15} />
                  </summary>
                  <p>
                    <Inline>{x.t}</Inline>
                  </p>
                </details>
              </li>
            ) : (
              <li key={x.t}>
                <p>
                  <Inline>{x.t}</Inline>
                </p>
              </li>
            )
          )}
        </ul>
      );
    case 'fx':
      return (
        <ul className="bcard__fx">
          {row.items.map((t) => (
            <li key={t}>
              <Inline>{t}</Inline>
            </li>
          ))}
        </ul>
      );
    case 'warmth':
      return (
        <p className="bcard__warmth">
          {row.items.map((t) => (
            <span key={t}>
              <Inline>{t}</Inline>
            </span>
          ))}
        </p>
      );
    case 'alts':
      return (
        <ul className="bcard__alts">
          {row.items.map((a) => (
            <li key={a.k}>
              <small>{a.k}</small> {a.t}
            </li>
          ))}
        </ul>
      );
    case 'photos':
      // A home's pictures: the first one large, the rest small beneath it; all open in the lightbox.
      return <Gallery className="gallery--card" images={row.items.map((x) => ({ src: url(x.src), alt: x.alt }))} />;
    case 'img':
      return <img className="bcard__img" src={url(row.src)} alt={row.alt} loading="lazy" />;
    case 'figure':
      return <img className="bcard__figure" src={url(row.src)} alt={row.alt} loading="lazy" decoding="async" />;
    case 'trainers':
      // Skills & Levelling: each trainer behind a seal of their rank (bronze 50, silver 75, gold 90), and their render if `img`.
      return (
        <ul className="trainers">
          {row.items.map((x) => {
            const rank = TRAINER_RANKS.find(([min]) => x.max >= min)?.[1] ?? 'Journeyman';
            return (
              <li key={x.name} className={`trainer trainer--${rank.toLowerCase()}${x.img ? ' trainer--pic' : ''}`}>
                {/* with a render (`img`), the seal sits at its feet; the picture opens full size */}
                <span className="trainer__fig">
                  {x.img && <Thumb src={x.img} alt={x.name} className="trainer__pic" size={{}} />}
                  <span className="seal" title={`${rank}: trains to ${x.max}`}>
                    <svg viewBox="0 0 40 40" aria-hidden="true">
                      <path d="M20 2 38 20 20 38 2 20Z" />
                      <path d="M20 7 33 20 20 33 7 20Z" />
                    </svg>
                    <b>{x.max}</b>
                  </span>
                </span>
                <div>
                  <p className="trainer__name">
                    {x.name}
                    <small>{rank}</small>
                  </p>
                  <p className="trainer__where">
                    <Inline>{x.t}</Inline>
                  </p>
                  {x.join && <p className="trainer__join">{x.join} only</p>}
                </div>
              </li>
            );
          })}
        </ul>
      );
    case 'kv':
      return (
        <dl className="bcard__kv">
          {row.items.map((a) => (
            <div key={a.k}>
              <dt>{a.k}</dt>
              <dd>
                <Inline>{a.t}</Inline>
              </dd>
            </div>
          ))}
        </dl>
      );
    case 'needs':
      return (
        <p className="bcard__needs">
          <small>{row.k}</small>
          {row.items.map((n) => (
            <a href={`#${n.id}`} key={n.id}>
              {n.t}
            </a>
          ))}
        </p>
      );
    case 'rank':
      return (
        <p className="bcard__rank">
          {row.t && <b>{row.t}</b>}
          {row.items.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </p>
      );
    case 'how':
      // A home's fold-out (Player Homes): numbered steps to get it, then notes under their own heading.
      return (
        <details className="bcard__how">
          <summary>{row.t ?? 'How to get it'}</summary>
          {row.steps && (
            <ol>
              {row.steps.map((s) => (
                <li key={s}>
                  <Inline>{s}</Inline>
                </li>
              ))}
            </ol>
          )}
          {row.items && (
            <>
              {row.steps && <h4>{row.k ?? 'In LoreRim'}</h4>}
              <ul>
                {row.items.map((s) => (
                  <li key={s}>
                    <Inline>{s}</Inline>
                  </li>
                ))}
              </ul>
            </>
          )}
        </details>
      );
    case 'where':
      return (
        <p className="bcard__where">
          <Icon name="pin" size={15} />
          <span>
            <Inline>{row.t}</Inline>
          </span>
        </p>
      );
    default:
      // ing, bonus, gate, penalty, note, desc, text
      return (
        <p className={`bcard__${row.c}`}>
          <Inline>{row.t}</Inline>
        </p>
      );
  }
}

export const rowText = (item) =>
  [item.name, item.badge, ...item.rows.flatMap((r) => [r.t, ...(r.steps || []), ...(r.items || []).flatMap((x) => (typeof x === 'string' ? x : [x.name, x.t]))])]
    .filter(Boolean)
    .join(' ');

const text = (item) =>
  [rowText(item)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

/** The categories on show: with `paths` in the data, only the chosen path's (none until one is chosen). */
const visible = (data, path) => {
  // With `tabs`, a path is always chosen: the first until another is.
  const p = data.paths?.find((x) => x.id === path) ?? (data.tabs ? data.paths[0] : null);
  if (!data.paths) return data.categories;
  return p ? data.categories.filter((c) => p.categories.includes(c.id)) : [];
};

/**
 * Table-of-contents entries for a data file's categories. On the map (`mv` from useMapView) the map has
 * no sections: the entries are the maps to choose between instead (none when there is only one).
 */
export const browserToc = (data, path, mv) => {
  if (mv?.view === 'map') {
    return data.maps.length > 1 ? data.maps.map((m) => ({ level: 2, text: m.title, id: `map-${m.id}`, current: m.id === mv.mapId })) : [];
  }
  // With tabs, every section is listed and the one on show is marked `current`.
  if (data.tabs) {
    const on = new Set(visible(data, path).map((c) => c.id));
    return data.categories.map((c) => ({ level: 2, text: c.title, id: slugify(c.title), current: on.has(c.id) }));
  }
  // `tocItems` on a section lists its cards by name instead of the section's title (Followers).
  return visible(data, path).flatMap((c) =>
    c.tocItems ? c.items.map((it) => ({ level: 2, text: it.name, id: it.id })) : [{ level: 2, text: c.title, id: slugify(c.title) }]
  );
};

/** The path holding the thing an address's #id points at: the path itself, a section or a card. */
function pathOf(data, id) {
  if (!id || !data.paths) return null;
  const holds = (c) => c.id === id || slugify(c.title) === id || c.items.some((it) => it.id === id);
  // A path's own markdown (`lead`, `after`): its headings are in that path too.
  const inMd = (p) => headings(`${p.lead ?? ''}\n${p.after ?? ''}`).some((h) => h.id === id);
  return data.paths.find((p) => p.id === id || inMd(p) || data.categories.some((c) => p.categories.includes(c.id) && holds(c)))?.id ?? null;
}
const hashId = () => decodeURIComponent(location.hash.slice(1));
const motion = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

/**
 * The chosen path of a browser with `paths`, kept in step with the address: #<path id>, or the #id of
 * anything inside a path (a nav search result), opens that path. Returns [path, choose].
 */
export function usePath(data) {
  const [path, setPath] = useState(() => pathOf(data, hashId()));
  useEffect(() => {
    if (!data.paths) return;
    const follow = () => {
      const id = hashId();
      const p = id ? pathOf(data, id) : null;
      if (id && !p) return;
      // Rendered now, so the card the address points at exists to scroll to (a perk tree finds its own).
      flushSync(() => setPath(p));
      // A card or perk inside the path, or (with tabs) the newly shown section's heading.
      if (p && (id !== p || data.tabs)) document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: motion() });
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, [data]);
  const choose = (id) => {
    history.pushState(null, '', `#${id}`);
    flushSync(() => setPath(id));
    // Phones stack the cards: bring the sections up if they start below the screen.
    const first = document.querySelector('.browser__part, .browser__cat');
    if (first && first.getBoundingClientRect().top > innerHeight * 0.75) first.scrollIntoView({ block: 'start', behavior: motion() });
  };
  return [path, choose];
}

/** The picture cards a browser with `paths` opens on. */
function Paths({ paths, path, choose }) {
  return (
    <ul className="paths" aria-label="Choose one">
      {paths.map((p) => (
        <li key={p.id}>
          <a
            className={`gcard paths__card ${p.img ? '' : 'gcard--plain'} ${p.id === path ? 'is-current' : ''}`}
            href={`#${p.id}`}
            aria-current={p.id === path ? 'true' : undefined}
            onClick={(e) => {
              e.preventDefault();
              choose(p.id);
            }}
          >
            <span className="gcard__media">
              {p.img ? (
                <img src={url(p.img)} alt="" loading="lazy" />
              ) : (
                <span className="gcard__icon">
                  <Icon name={p.icon} size={30} />
                </span>
              )}
            </span>
            <span className="gcard__body">
              <b>{p.title}</b>
              <span>{p.desc}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * How a card fits the race chosen in the picker: 'start' (starts with it), 'can' (can follow it),
 * 'other' (only through a quest or the like) or 'off' (cannot); null with no race chosen or no `pick`.
 */
function pickFit(item, picked) {
  const p = item.pick;
  if (!picked || !p) return null;
  if (p.start.includes(picked)) return 'start';
  if (p.can.includes(picked)) return 'can';
  return p.other ? 'other' : 'off';
}

const PICK_KEY = 'lorerim-race';
/** The race chosen in a picker, remembered between visits (and between guides that offer one). */
function usePicked(picker) {
  const [picked, setPicked] = useState(() => {
    try {
      const v = localStorage.getItem(PICK_KEY);
      return picker?.options.includes(v) ? v : null;
    } catch {
      return null;
    }
  });
  const pick = (v) => {
    setPicked(v);
    try {
      if (v) localStorage.setItem(PICK_KEY, v);
      else localStorage.removeItem(PICK_KEY);
    } catch {
      /* private mode: just don't remember */
    }
  };
  return [picked, pick];
}

/** The race picker: one button per race, and what the choice means across the whole list. */
function Picker({ data, picker, picked, pick, noun }) {
  const all = data.categories.flatMap((c) => c.items);
  const count = (fit) => all.filter((it) => pickFit(it, picked) === fit).length;
  return (
    <div className="picker">
      <p className="picker__label">{picker.label}</p>
      <div className="picker__options" role="group" aria-label={picker.label}>
        {picker.options.map((o) => (
          <button type="button" key={o} aria-pressed={o === picked} onClick={() => pick(o === picked ? null : o)}>
            {o}
          </button>
        ))}
      </div>
      <p className="picker__sum" aria-live="polite">
        {picked ? (
          <>
            <span>
              <i className="stat-key stat-key--h" /> <b>{count('start')}</b> to start with
            </span>
            <span>
              <i className="stat-key" /> <b>{count('start') + count('can')}</b> you can follow
            </span>
            {count('other') > 0 && (
              <span>
                <i className="stat-key" /> <b>{count('other')}</b> through a quest
              </span>
            )}
            <span>
              <i className="stat-key stat-key--off" /> <b>{count('off')}</b> closed to {/^[AEIOU]/.test(picked) ? 'an' : 'a'} {picked}
            </span>
            <button type="button" className="picker__clear" onClick={() => pick(null)}>
              Clear
            </button>
          </>
        ) : (
          <span>Choose a race to see which {noun} it can follow.</span>
        )}
      </p>
    </div>
  );
}

const VIEW_KEY = 'lorerim-view-';
/** The map an address points at: #map-<id>, or the #id of an item pinned on it. */
function mapOfHash(data) {
  const id = hashId();
  const named = data.maps.find((m) => id === `map-${m.id}`);
  if (named) return named.id;
  const item = data.categories.flatMap((c) => c.items).find((it) => it.id === id && it.at);
  return item ? (item.map ?? data.maps[0].id) : null;
}

/**
 * Map or cards, for a browser whose data has `maps`: the map on desktop and the cards on phones, until
 * the reader chooses (remembered per guide); and which map is shown, kept in step with the address (#map-<id>, the
 * contents bar's links). An address pointing at a section heading brings the cards back, since the
 * map has no sections. Returns { view, setView, mapId, setMapId }; used by the page, which lists the
 * maps or the sections in its contents bar to match.
 */
export function useMapView(data, noun) {
  const key = VIEW_KEY + noun;
  const [view, set] = useState(() => {
    if (!data.maps) return 'cards';
    // Arriving on a section heading's address: the cards, which have it.
    if (data.categories.some((c) => slugify(c.title) === hashId())) return 'cards';
    // Unless the reader chose before: the map on desktop, the cards on phones (where the map is small).
    const fallback = matchMedia('(max-width: 900px)').matches ? 'cards' : 'map';
    try {
      const v = localStorage.getItem(key);
      return v === 'cards' || v === 'map' ? v : fallback;
    } catch {
      return fallback;
    }
  });
  const setView = (v) => {
    set(v);
    try {
      localStorage.setItem(key, v);
    } catch {
      /* private mode: just don't remember */
    }
  };
  const [mapId, setMapId] = useState(() => (data.maps ? (mapOfHash(data) ?? data.maps[0].id) : null));
  useEffect(() => {
    if (!data.maps) return;
    const follow = () => {
      const id = hashId();
      const m = mapOfHash(data);
      if (m && id === `map-${m}`) {
        // A map chosen in the contents bar: show it, and bring it up if it was scrolled away.
        flushSync(() => {
          setView('map');
          setMapId(m);
        });
        const el = document.querySelector('.mapview');
        if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: motion() });
        return;
      }
      if (m && view === 'map') return setMapId(m);
      if (view === 'map' && data.categories.some((c) => slugify(c.title) === id)) {
        flushSync(() => setView('cards'));
        document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: motion() });
      }
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  });
  return { view, setView, mapId, setMapId };
}

/**
 * One card. With `align` (a number of rows), the card's title and its first `align` rows sit on the
 * grid's own row tracks (a subgrid), so they line up with the cards beside it whatever the length
 * of their text; the rest of the card goes in one last track, so a fold-out opening there does not
 * stretch its neighbours.
 */
function Card({ item, align, picked, profile, noId }) {
  const fit = pickFit(item, picked);
  // A copy of a card shown elsewhere on the page (the start picker's results) has no id of its own.
  const id = noId ? undefined : item.id;
  const head = (
    <header>
      <h3>{item.name}</h3>
      {fit === 'start' && <span className="bcard__badge bcard__badge--start">Your starting deity</span>}
      {fit === 'other' && <span className="bcard__badge bcard__badge--quest">Through a quest</span>}
      {fit === 'off' && <span className="bcard__badge bcard__badge--off">Closed to {picked}</span>}
      {item.badge && !['start', 'other', 'off'].includes(fit) && <span className="bcard__badge">{item.badge}</span>}
    </header>
  );
  const rows = (list) => list.map((row, i) => <Row row={row} picked={picked} key={i} />);
  const cls = `bcard${align ? ' bcard--aligned' : ''}${fit ? ` bcard--${fit}` : ''}`;
  if (profile) {
    // A profile (Followers): the picture down the left, everything else beside it.
    const pic = item.rows.find((r) => r.c === 'figure' || r.c === 'img');
    return (
      <article className={`${cls} bcard--profile${pic ? '' : ' bcard--nopic'}`} id={id}>
        {pic && <div className="bcard__pic">{rows([pic])}</div>}
        <div className="bcard__body">
          {head}
          {rows(item.rows.filter((r) => r !== pic))}
        </div>
      </article>
    );
  }
  if (!align) {
    return (
      <article className={cls} id={id}>
        {head}
        {rows(item.rows)}
      </article>
    );
  }
  // A last `where` row (Followers) gets a track of its own, so the pins and the row above them both
  // line up across the row however many lines a place takes.
  const foot = align < item.rows.length - 1 && item.rows.at(-1).c === 'where' ? item.rows.at(-1) : null;
  const rest = item.rows.slice(align, foot ? -1 : undefined);
  return (
    <article className={cls} id={id} style={{ '--rows': align + 1 + (rest.length > 0) + !!foot }}>
      {head}
      {rows(item.rows.slice(0, align))}
      {rest.length > 0 && <div className="bcard__rest">{rows(rest)}</div>}
      {foot && rows([foot])}
    </article>
  );
}

/**
 * A filterable grid of cards, grouped by category (the Food and Dolls guides).
 * `data` is { legend, categories: [{ id, title, blurb, items: [{ name, badge, rows }] }] }.
 * The game guides (src/guides/game.js) add: an `id` per item, which becomes the card's link;
 * `wide` on a category for roomier cards; `tocItems`, the contents bar lists its cards by name, not its title;
 * `untitled`, no heading over its cards; `profile`, one card per row with its picture down the left (Followers); `tree`, a perk tree drawn instead of the cards: a perk
 * is read by selecting it in the tree; and `paths` ([{ id, title, desc, icon, img, categories }]):
 * picture cards the page opens on, each showing only its categories. `path` and `choose` come from
 * usePath(). A search with no path chosen looks through every category. `picker` ({ label, options })
 * shows a race picker over the cards; each item's `pick` ({ can, start, other }) says how it fits
 * the chosen race, and the card is faded or marked to match (Deities). `maps` (see MapView.jsx) opens the
 * guide on a map, with a switch to the cards; items with `at: [x%, y%]` are pinned on it (Standing
 * Stones, Player Homes). `mapHint` is the line shown until a pin is chosen. `mv` is the page's
 * useMapView(), which holds the map / cards choice so the contents bar can follow it. `quiz` (see
 * StartPicker.jsx) asks a few questions over the cards and shows the ones that fit (Starting a new game).
 */
export default function Browser({ data, query = '', noun = 'entries', path = null, choose, mv, renderMd }) {
  const [picked, pick] = usePicked(data.picker);
  const { view, setView, mapId, setMapId } = mv ?? { view: 'cards' };
  const q = query.trim().toLowerCase();
  const cats = (q && !path ? data.categories : visible(data, path))
    .map((c) => ({ ...c, shown: q ? c.items.filter((item) => text(item).includes(q)) : c.items }))
    .filter((c) => c.shown.length);

  return (
    <div className="browser">
      {data.quiz && (
        <StartPicker quiz={data.quiz} items={data.categories.flatMap((c) => c.items)} card={(item) => <Card item={item} noId />} />
      )}

      {data.legend?.length > 0 && (
        <ul className="browser__legend">
          {data.legend.map((l) => (
            <li key={l.t}>
              <i className={`stat-key stat-key--${l.k}`} />
              <span>
                <Inline>{l.t}</Inline>
              </span>
            </li>
          ))}
        </ul>
      )}

      {data.picker && <Picker data={data} picker={data.picker} picked={picked} pick={pick} noun={noun} />}

      {data.paths && !data.tabs && (data.pathStyle === 'sky' ? <Sky paths={data.paths} path={path} choose={choose} /> : <Paths paths={data.paths} path={path} choose={choose} />)}

      {/* A path's own markdown before its sections (Skills & Levelling); `renderMd` places its blocks. */}
      {!q && pathMd(data, path, 'lead', renderMd)}

      {data.maps && (
        <div className="viewswitch" role="group" aria-label="Show as">
          {[
            ['map', 'Map', 'pin'],
            ['cards', 'Cards', 'grid'],
          ].map(([v, t, icon]) => (
            <button type="button" key={v} aria-pressed={view === v} onClick={() => setView(v)}>
              <Icon name={icon} size={15} />
              {t}
            </button>
          ))}
        </div>
      )}

      {view === 'map' && (
        <MapView
          maps={data.maps}
          mapId={mapId}
          setMapId={setMapId}
          hint={data.mapHint}
          categories={data.categories}
          match={(item) => !q || text(item).includes(q)}
          card={(item) => <Card item={item} picked={picked} />}
        />
      )}

      {view === 'cards' && cats.map((c) => (
        <section className="browser__cat" key={c.id}>
          {!c.untitled && (
            <header>
              <h2 id={slugify(c.title)}>{c.title}</h2>
              {!c.full && (
                <span className="browser__count">
                  {c.shown.length} {c.shown.length === 1 ? noun.replace(/ies$/, 'y').replace(/s$/, '') : noun}
                </span>
              )}
            </header>
          )}
          {c.blurb && (
            <p className="browser__blurb">
              <Inline>{c.blurb}</Inline>
            </p>
          )}
          {c.tree ? (
            <PerkTree
              tree={c.tree}
              title={c.title}
              detail={(id) => {
                const item = c.items.find((it) => it.id === id);
                return (
                  item && (
                    <>
                      <h3>
                        <a href={`#${item.id}`}>{item.name}</a>
                      </h3>
                      {item.rows.map((row, i) => (
                        <Row row={row} key={i} />
                      ))}
                    </>
                  )
                );
              }}
            />
          ) : (
          <div className={`browser__grid ${c.wide ? 'browser__grid--wide' : ''} ${c.full || c.profile ? 'browser__grid--full' : ''}`}>
            {c.shown.map((item) => (
              <Card item={item} align={c.align} picked={picked} profile={c.profile} key={item.id || item.name} />
            ))}
          </div>
          )}
        </section>
      ))}

      {!q && pathMd(data, path, 'after', renderMd)}

      {view === 'cards' && q && cats.length === 0 && <p className="md__empty">Nothing matches “{query.trim()}”.</p>}
    </div>
  );
}

/** The chosen path's `lead` or `after` markdown, through the page's renderer (which places blocks such as the bestiary). */
function pathMd(data, path, key, renderMd) {
  const text = data.paths?.find((p) => p.id === path)?.[key];
  return text && renderMd ? <div className="browser__part">{renderMd(text)}</div> : null;
}

/** Faint background stars for the sky, the same on every visit (a small seeded random). */
const SKY_DUST = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 90 }, () => ({ x: rnd() * 100, y: rnd() * 100, r: 1 + Math.round(rnd() * 1.2), o: 0.15 + rnd() * 0.45 }));
})();

/**
 * Paths as the skills menu's night sky (Skills & Levelling): each path a constellation (`stars`: [x, y] in a
 * 160 x 120 box, `links`: pairs of star indexes), named under it with a skill bar. Choosing one lights it and
 * the view pushes in on it, as the game does when you pick a skill; the others fade.
 */
function Sky({ paths, path, choose }) {
  const at = paths.findIndex((p) => p.id === path);
  return (
    <div className={`sky${path ? ' has-choice' : ''}`} style={{ '--focus': at < 0 ? 1 : at }}>
      <span className="sky__dust" aria-hidden="true">
        {SKY_DUST.map((d, i) => (
          <i key={i} style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.r}px`, height: `${d.r}px`, opacity: d.o }} />
        ))}
      </span>
      <ul className="sky__list" aria-label="Choose one">
        {paths.map((p) => (
          <li key={p.id}>
            <a
              className={`sky__item${p.id === path ? ' is-current' : ''}`}
              href={`#${p.id}`}
              aria-current={p.id === path ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault();
                choose(p.id);
              }}
            >
              <svg className="sky__shape" viewBox="0 0 160 120" aria-hidden="true">
                {p.links.map(([a, b]) => (
                  <line key={`${a}-${b}`} x1={p.stars[a][0]} y1={p.stars[a][1]} x2={p.stars[b][0]} y2={p.stars[b][1]} />
                ))}
                {p.stars.map(([x, y], i) => (
                  <g key={i} transform={`translate(${x} ${y})`} style={{ '--i': i }}>
                    <circle className="sky__halo" r={i ? 7 : 10} />
                    <path className="sky__star" d={i ? 'M0 -3.6L3.6 0 0 3.6 -3.6 0z' : 'M0 -5L5 0 0 5 -5 0z'} />
                  </g>
                ))}
              </svg>
              <span className="sky__text">
                <b>{p.title}</b>
                <span className="sky__bar" aria-hidden="true">
                  <i />
                </span>
                <span className="sky__desc">{p.desc}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
