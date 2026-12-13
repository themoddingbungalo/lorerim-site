import { Fragment } from 'react';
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

/** Table-of-contents entries for a data file's categories. */
export const browserToc = (data) => data.categories.map((c) => ({ level: 2, text: c.title, id: slugify(c.title) }));

/**
 * A filterable grid of cards, grouped by category (the Food and Dolls guides).
 * `data` is { legend, categories: [{ id, title, blurb, items: [{ name, badge, rows }] }] }.
 * The game guides (src/guides/game.js) add: an `id` per item, which becomes the card's link;
 * `wide` on a category for roomier cards; and `tree`, a perk tree drawn instead of the cards: a perk
 * is read by selecting it in the tree.
 */
export default function Browser({ data, query = '', noun = 'entries' }) {
  const q = query.trim().toLowerCase();
  const cats = data.categories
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
