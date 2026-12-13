import { Fragment, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { url } from '../config.js';
import Icon from './Icons.jsx';
import PerkTree from './PerkTree.jsx';
import { slugify } from './Md.jsx';

/** **bold** and *italic* inside a data string. */
function Inline({ children }) {
  return children.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((part, i) =>
    part.startsWith('**') ? (
      <b key={i}>{part.slice(2, -2)}</b>
    ) : part.startsWith('*') ? (
      <em key={i}>{part.slice(1, -1)}</em>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );
}

/** One line of a card. `c` is the kind of line, as written in the data file. */
function Row({ row }) {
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
              <li className={x.start ? 'is-start' : x.on ? 'is-on' : undefined} key={x.t}>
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
    case 'img':
      return <img className="bcard__img" src={url(row.src)} alt={row.alt} loading="lazy" />;
    case 'figure':
      return <img className="bcard__figure" src={url(row.src)} alt={row.alt} loading="lazy" decoding="async" />;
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
  [item.name, item.badge, ...item.rows.flatMap((r) => [r.t, ...(r.items || []).flatMap((x) => (typeof x === 'string' ? x : [x.name, x.t]))])]
    .filter(Boolean)
    .join(' ');

const text = (item) =>
  [rowText(item)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

/** The categories on show: with `paths` in the data, only the chosen path's (none until one is chosen). */
const visible = (data, path) => {
  const p = data.paths?.find((x) => x.id === path);
  if (!data.paths) return data.categories;
  return p ? data.categories.filter((c) => p.categories.includes(c.id)) : [];
};

/** Table-of-contents entries for a data file's categories. */
export const browserToc = (data, path) => visible(data, path).map((c) => ({ level: 2, text: c.title, id: slugify(c.title) }));

/** The path holding the thing an address's #id points at: the path itself, a section or a card. */
function pathOf(data, id) {
  if (!id || !data.paths) return null;
  const holds = (c) => c.id === id || slugify(c.title) === id || c.items.some((it) => it.id === id);
  return data.paths.find((p) => p.id === id || data.categories.some((c) => p.categories.includes(c.id) && holds(c)))?.id ?? null;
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
      if (p && id !== p) document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: motion() });
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, [data]);
  const choose = (id) => {
    history.pushState(null, '', `#${id}`);
    flushSync(() => setPath(id));
    // Phones stack the cards: bring the sections up if they start below the screen.
    const first = document.querySelector('.browser__cat');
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
 * One card. With `align` (a number of rows), the card's title and its first `align` rows sit on the
 * grid's own row tracks (a subgrid), so they line up with the cards beside it whatever the length
 * of their text; the rest of the card goes in one last track, so a fold-out opening there does not
 * stretch its neighbours.
 */
function Card({ item, align }) {
  const head = (
    <header>
      <h3>{item.name}</h3>
      {item.badge && <span className="bcard__badge">{item.badge}</span>}
    </header>
  );
  const rows = (list) => list.map((row, i) => <Row row={row} key={i} />);
  if (!align) {
    return (
      <article className="bcard" id={item.id}>
        {head}
        {rows(item.rows)}
      </article>
    );
  }
  const rest = item.rows.slice(align);
  return (
    <article className="bcard bcard--aligned" id={item.id} style={{ '--rows': align + 1 + (rest.length > 0) }}>
      {head}
      {rows(item.rows.slice(0, align))}
      {rest.length > 0 && <div className="bcard__rest">{rows(rest)}</div>}
    </article>
  );
}

/**
 * A filterable grid of cards, grouped by category (the Food and Dolls guides).
 * `data` is { legend, categories: [{ id, title, blurb, items: [{ name, badge, rows }] }] }.
 * The game guides (src/guides/game.js) add: an `id` per item, which becomes the card's link;
 * `wide` on a category for roomier cards; `tree`, a perk tree drawn instead of the cards: a perk
 * is read by selecting it in the tree; and `paths` ([{ id, title, desc, icon, img, categories }]):
 * picture cards the page opens on, each showing only its categories. `path` and `choose` come from
 * usePath(). A search with no path chosen looks through every category.
 */
export default function Browser({ data, query = '', noun = 'entries', path = null, choose }) {
  const q = query.trim().toLowerCase();
  const cats = (q && !path ? data.categories : visible(data, path))
    .map((c) => ({ ...c, shown: q ? c.items.filter((item) => text(item).includes(q)) : c.items }))
    .filter((c) => c.shown.length);

  return (
    <div className="browser">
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

      {data.paths && <Paths paths={data.paths} path={path} choose={choose} />}

      {cats.map((c) => (
        <section className="browser__cat" key={c.id}>
          <header>
            <h2 id={slugify(c.title)}>{c.title}</h2>
            <span className="browser__count">
              {c.shown.length} {noun}
            </span>
          </header>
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
          <div className={`browser__grid ${c.wide ? 'browser__grid--wide' : ''}`}>
            {c.shown.map((item) => (
              <Card item={item} align={c.align} key={item.id || item.name} />
            ))}
          </div>
          )}
        </section>
      ))}

      {q && cats.length === 0 && <p className="md__empty">Nothing matches “{query.trim()}”.</p>}
    </div>
  );
}
