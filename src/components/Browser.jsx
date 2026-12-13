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
  [item.name, item.badge, ...item.rows.flatMap((r) => [r.t, ...(r.items || []).map((x) => (typeof x === 'string' ? x : x.t))])]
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
              <article className="bcard" key={item.id || item.name} id={item.id}>
                <header>
                  <h3>{item.name}</h3>
                  {item.badge && <span className="bcard__badge">{item.badge}</span>}
                </header>
                {item.rows.map((row, i) => (
                  <Row row={row} key={i} />
                ))}
              </article>
            ))}
          </div>
          )}
        </section>
      ))}

      {q && cats.length === 0 && <p className="md__empty">Nothing matches “{query.trim()}”.</p>}
    </div>
  );
}
