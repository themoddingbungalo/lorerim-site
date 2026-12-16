import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { url } from '../config.js';
import { reducedMotion } from '../lib/scroll.js';
import Icon from './Icons.jsx';
import { Inline } from './Browser.jsx';

/*
 * The Expanded Followers page, laid out like a bestiary: "The company" (who has conversations with
 * whom, drawn as a constellation), a strip of portraits, and the chosen follower's codex page, a
 * two-page spread with their picture and story on one side and a key of what they say on the
 * other, then their notes and quest journal. It reads the guide's JSON (`"codex": true`): each
 * follower's rows, and the `dialogue` that tools/query/dialogue.mjs writes. `#<id>` picks a page.
 */

/** Questlines in the commentary key, in the game's order; the optional ones only when a follower has them. */
const QUESTLINES = [
  { line: 'Main quest', icon: 'claw' },
  { line: 'Dawnguard', icon: 'crossbow' },
  { line: 'Dragonborn', icon: 'book' },
  { line: 'Companions', icon: 'moon' },
  { line: 'College of Winterhold', label: 'College', icon: 'eye' },
  { line: 'Thieves Guild', icon: 'key' },
  { line: 'Dark Brotherhood', icon: 'hand' },
  { line: 'Civil War', icon: 'banner' },
  { line: 'Daedric quests', icon: 'star' },
  { line: 'Side quests', icon: 'scroll' },
  { line: 'Creation Club', icon: 'gem', optional: true },
  { line: 'Other mods', icon: 'grid', optional: true },
];
/** Diamonds lit for a questline: a remark or two, a fair amount, a lot. */
const level = (n) => (n >= 40 ? 3 : n >= 10 ? 2 : n > 0 ? 1 : 0);
const LEVELS = ['Nothing', 'A few lines', 'Many lines', 'A great deal'];

/** The ring of the company, clockwise from the left, in the order that keeps its lines short. */
const RING = ['inigo', 'lucien', 'auri', 'gore', 'taliesin', 'remiel', 'serana'];

const headOf = (src) => src && src.replace(/followers\/([^/]+)\.webp$/, 'followers/heads/$1.webp');
const nf = new Intl.NumberFormat('en');

/** Everyone in the Followers guide, by name: their id there and their round portrait. */
function people(roster) {
  const out = new Map();
  for (const c of roster?.categories ?? []) {
    for (const it of c.items) {
      const fig = it.rows.find((r) => r.c === 'figure');
      out.set(it.name, { id: it.id, name: it.name, head: headOf(fig?.src), href: url(`/guides/world/followers/#${it.id}`) });
    }
  }
  return out;
}

export default function Codex({ data, roster }) {
  const items = useMemo(() => data.categories.flatMap((c) => c.items), [data]);
  const who = useMemo(() => people(roster), [roster]);
  const byName = useMemo(() => new Map(items.map((it) => [it.name, it])), [items]);
  const fromHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    return items.some((it) => it.id === h) ? h : null;
  };
  const [id, setId] = useState(() => fromHash() ?? items[0]?.id);
  const book = useRef(null);
  const strip = useRef(null);

  useEffect(() => {
    const on = () => fromHash() && setId(fromHash());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  });

  const pick = (next, { scroll = false } = {}) => {
    setId(next);
    history.replaceState(null, '', `#${next}`);
    if (scroll) book.current?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    strip.current?.querySelector(`[data-id="${next}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const i = Math.max(
    0,
    items.findIndex((it) => it.id === id),
  );
  const item = items[i];
  const step = (d) => pick(items[(i + d + items.length) % items.length].id);
  const onKey = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = items[(i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length].id;
    pick(next);
    strip.current?.querySelector(`[data-id="${next}"]`)?.focus();
  };

  return (
    <div className="codex">
      <Company items={items} who={who} byName={byName} current={id} pick={(x) => pick(x, { scroll: true })} />

      <div className="codex__book" ref={book}>
        <div className="codex__strip" role="tablist" aria-label="Followers" ref={strip} onKeyDown={onKey}>
          {items.map((it) => {
            const fig = it.rows.find((r) => r.c === 'figure');
            const on = it.id === id;
            return (
              <button
                type="button"
                role="tab"
                key={it.id}
                data-id={it.id}
                aria-selected={on}
                aria-controls="codex-page"
                tabIndex={on ? 0 : -1}
                className={on ? 'is-on' : undefined}
                onClick={() => pick(it.id)}
              >
                <img src={url(headOf(fig?.src))} alt="" width="160" height="160" loading="lazy" decoding="async" />
                <span>{it.name}</span>
              </button>
            );
          })}
        </div>

        {item && (
          <Page
            item={item}
            who={who}
            byName={byName}
            pick={pick}
            step={step}
            prev={items[(i - 1 + items.length) % items.length]}
            next={items[(i + 1) % items.length]}
            key={item.id}
          />
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// The company: who has conversations with whom

function Company({ items, who, byName, current, pick }) {
  const [hot, setHot] = useState(null);
  const g = useMemo(() => constellation(items, who), [items, who]);
  const near = useMemo(() => {
    if (!hot) return null;
    const s = new Set([hot]);
    for (const e of g.edges) if (e.a === hot || e.b === hot) s.add(e.a).add(e.b);
    return s;
  }, [hot, g]);
  const talkers = items.filter((it) => it.dialogue?.banter?.length);

  return (
    <section className="company" aria-labelledby="company-title">
      <header className="company__head">
        <p className="codex__kicker">The company</p>
        <h2 id="company-title">Who talks to whom</h2>
        <p className="company__how">
          A line joins two followers who have conversations with each other; the brighter the line, the more scenes they share. Gold lines join the followers on
          this page, grey ones others from the <a href={url('/guides/world/followers/')}>Followers</a> guide. Pick a follower to open their page.
        </p>
      </header>

      <svg
        className="company__web"
        viewBox={`0 0 ${g.w} ${g.h}`}
        role="group"
        aria-label="Followers and who they have conversations with"
        onMouseLeave={() => setHot(null)}
      >
        <defs>
          <clipPath id="company-round" clipPathUnits="objectBoundingBox">
            <circle cx="0.5" cy="0.5" r="0.5" />
          </clipPath>
          <radialGradient id="company-glow">
            <stop offset="0" stopColor="rgb(255 204 153 / 0.10)" />
            <stop offset="1" stopColor="rgb(255 204 153 / 0)" />
          </radialGradient>
        </defs>
        <ellipse cx={g.cx} cy={g.cy} rx={g.w * 0.36} ry={g.h * 0.4} fill="url(#company-glow)" />
        {g.notes.map((n) => (
          <text className="company__note" x={n.x} y={n.y} key={n.t}>
            {n.t}
          </text>
        ))}
        <g className="company__edges">
          {g.edges.map((e) => {
            const lit = near && (e.a === hot || e.b === hot);
            return (
              <g key={`${e.a}|${e.b}`} className={`${e.core ? 'is-core' : ''}${lit ? ' is-lit' : ''}${near && !lit ? ' is-dim' : ''}`}>
                <path d={e.d} style={{ '--w': e.width, '--o': e.opacity }} />
              </g>
            );
          })}
        </g>
        {g.nodes.map((n) => {
          const dim = near && !near.has(n.key);
          const cls = `company__node${n.core ? ' is-core' : ''}${n.key === current ? ' is-current' : ''}${dim ? ' is-dim' : ''}${n.key === hot ? ' is-hot' : ''}${n.alone ? ' is-alone' : ''}`;
          const body = (
            <>
              <circle className="company__ring" cx={n.x} cy={n.y} r={n.r + 3} />
              {n.head && (
                <image
                  href={url(n.head)}
                  x={n.x - n.r}
                  y={n.y - n.r}
                  width={n.r * 2}
                  height={n.r * 2}
                  clipPath="url(#company-round)"
                  preserveAspectRatio="xMidYMid slice"
                />
              )}
              <text x={n.x} y={n.y + n.r + (n.core ? 22 : 17)}>
                {n.label}
              </text>
            </>
          );
          const hover = { onMouseEnter: () => setHot(n.key), onFocus: () => setHot(n.key), onBlur: () => setHot(null) };
          return n.core ? (
            <g
              key={n.key}
              className={cls}
              role="button"
              tabIndex={0}
              aria-label={`${n.name}: ${n.talks || 'no conversations with other followers'}. Open their page.`}
              onClick={() => pick(n.key)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick(n.key))}
              {...hover}
            >
              {body}
            </g>
          ) : (
            <a key={n.key} className={cls} href={n.href} aria-label={`${n.name}, in the Followers guide`} {...hover}>
              {body}
            </a>
          );
        })}
        {/* The picked follower's counts, over the portraits. */}
        <g className="company__counts">
          {near &&
            g.edges
              .filter((e) => e.a === hot || e.b === hot)
              .map((e) => (
                <text x={e.at(hot)[0]} y={e.at(hot)[1]} dy="0.35em" key={`${e.a}|${e.b}`}>
                  {e.scenes} {e.scenes === 1 ? 'scene' : 'scenes'}
                </text>
              ))}
        </g>
      </svg>

      {/* Phones: the same, as a list. */}
      <ul className="company__list">
        {talkers.map((it) => (
          <li key={it.id}>
            <button type="button" onClick={() => pick(it.id)}>
              <img src={url(headOf(it.rows.find((r) => r.c === 'figure')?.src))} alt="" width="160" height="160" loading="lazy" />
              <b>{it.name}</b>
            </button>
            <p>
              {it.dialogue.banter.map((b, k) => (
                <Fragment key={b.name}>
                  {k > 0 && ', '}
                  {byName.get(b.name) ? b.name : <a href={who.get(b.name)?.href}>{b.name}</a>} <small>{b.scenes}</small>
                </Fragment>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Where everyone goes. The followers who talk across mods are on a ring, in RING's order; a group
 * that only talks among itself (Katana's three) stands apart at the top left, and those who talk
 * to no one sit at the bottom left. The others they talk to go on an outer ring, each beside
 * those they talk to.
 */
function constellation(items, who) {
  const w = 1200;
  const h = 700;
  const cx = 700;
  const cy = 352;
  const nameToKey = new Map(items.map((it) => [it.name, it.id]));

  // Each pair once, with the larger of the two counts (each side counts the scenes it is in).
  const pairs = new Map();
  for (const it of items) {
    for (const b of it.dialogue?.banter ?? []) {
      const other = nameToKey.get(b.name) ?? `p:${b.name}`;
      const k = [it.id, other].sort().join('|');
      const was = pairs.get(k);
      pairs.set(k, { a: it.id, b: other, scenes: Math.max(was?.scenes ?? 0, b.scenes) });
    }
  }

  // Who is connected to whom, through anyone: the biggest web is the ring.
  const adj = new Map();
  const link = (a, b) => (adj.get(a) ?? adj.set(a, new Set()).get(a)).add(b);
  for (const p of pairs.values()) (link(p.a, p.b), link(p.b, p.a));
  const seen = new Set();
  const webs = [];
  for (const it of items) {
    if (seen.has(it.id) || !adj.has(it.id)) continue;
    const web = [];
    const stack = [it.id];
    seen.add(it.id);
    while (stack.length) {
      const x = stack.pop();
      if (!x.startsWith('p:')) web.push(x);
      for (const y of adj.get(x) ?? []) if (!seen.has(y)) (seen.add(y), stack.push(y));
    }
    webs.push(web);
  }
  webs.sort((a, b) => b.length - a.length);
  const ring = webs[0] ?? [];
  const groups = webs.slice(1);
  const alone = items.map((it) => it.id).filter((id) => !adj.has(id));

  const nodes = new Map();
  const place = (id, x, y, r = 34) => {
    const it = items.find((i) => i.id === id);
    const fig = it.rows.find((row) => row.c === 'figure');
    const talks = (it.dialogue?.banter ?? []).map((b) => `${b.name} (${b.scenes})`).join(', ');
    nodes.set(id, {
      key: id,
      name: it.name,
      label: it.name.replace(/^The /, ''),
      core: true,
      a: Math.atan2(y - cy, x - cx),
      x,
      y,
      r,
      head: headOf(fig?.src),
      talks,
      alone: !talks,
    });
  };
  const order = [...RING.filter((id) => ring.includes(id)), ...ring.filter((id) => !RING.includes(id))];
  order.forEach((id, k) => {
    // From the left, clockwise: the first and the last (Inigo and Serana, who share many partners) meet on the left.
    const a = Math.PI + (2 * Math.PI * (k + 0.5)) / order.length;
    place(id, cx + 250 * Math.cos(a), cy + 170 * Math.sin(a));
  });
  groups.forEach((g, n) => {
    g.forEach((id, k) => {
      const a = -Math.PI / 2 + (2 * Math.PI * k) / g.length;
      place(id, 150 + 72 * Math.cos(a), 150 + n * 230 + 72 * Math.sin(a), 30);
    });
  });
  alone.forEach((id, k) => place(id, 95 + k * 130, 628, 30));
  const notes = alone.length ? [{ x: 95 + ((alone.length - 1) * 130) / 2, y: 560, t: 'No conversations' }] : [];

  // The others: on an outer ring, at the mean angle of those they talk to, then spread so they don't overlap.
  const outer = new Map();
  for (const p of pairs.values()) {
    if (!p.b.startsWith('p:')) continue;
    const o = outer.get(p.b) ?? { key: p.b, name: p.b.slice(2), sin: 0, cos: 0 };
    const a = nodes.get(p.a).a;
    o.sin += Math.sin(a) * p.scenes;
    o.cos += Math.cos(a) * p.scenes;
    outer.set(p.b, o);
  }
  const others = [...outer.values()].map((o) => ({ ...o, a: Math.atan2(o.sin, o.cos) })).sort((x, y) => x.a - y.a);
  const gap = Math.min(0.42, ((2 * Math.PI) / Math.max(others.length, 1)) * 0.92);
  for (let pass = 0; pass < 200; pass++) {
    for (let k = 0; k < others.length; k++) {
      const p = others[k];
      const q = others[(k + 1) % others.length];
      let d = q.a - p.a;
      if (k === others.length - 1) d += 2 * Math.PI;
      if (others.length > 1 && d < gap) {
        p.a -= (gap - d) / 2;
        q.a += (gap - d) / 2;
      }
    }
  }
  for (const o of others) {
    const p = who.get(o.name);
    nodes.set(o.key, {
      key: o.key,
      name: o.name,
      label: o.name.split(' ')[0],
      x: cx + 440 * Math.cos(o.a),
      y: cy + 290 * Math.sin(o.a),
      r: 22,
      head: p?.head,
      href: p?.href,
    });
  }

  const max = Math.max(...[...pairs.values()].map((p) => p.scenes), 1);
  const edges = [...pairs.values()].map((p) => {
    const A = nodes.get(p.a);
    const B = nodes.get(p.b);
    // A gentle bow towards the middle, like a constellation's lines; straight within a group apart.
    const mx = (A.x + B.x) / 2;
    const my = (A.y + B.y) / 2;
    const bow = ring.includes(p.a) || ring.includes(p.b) ? 0.22 : 0;
    const c = [mx + (cx - mx) * bow, my + (cy - my) * bow];
    const t = Math.log(p.scenes + 1) / Math.log(max + 1);
    return {
      a: p.a,
      b: p.b,
      core: !p.b.startsWith('p:'),
      scenes: p.scenes,
      d: `M${A.x.toFixed(1)} ${A.y.toFixed(1)}Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${B.x.toFixed(1)} ${B.y.toFixed(1)}`,
      // Where the count goes when one end is picked: most of the way to the other end, so counts don't pile up.
      at: (from) => {
        const t = from === p.a ? 0.68 : 0.32;
        const u = 1 - t;
        return [u * u * A.x + 2 * u * t * c[0] + t * t * B.x, u * u * A.y + 2 * u * t * c[1] + t * t * B.y];
      },
      width: (1 + 2.6 * t).toFixed(2),
      opacity: (0.3 + 0.6 * t).toFixed(2),
    };
  });
  return { w, h, cx, cy, nodes: [...nodes.values()], edges, notes };
}

// ---------------------------------------------------------------------------------------------
// A codex page

function Page({ item, who, byName, pick, step, prev, next }) {
  const row = (c) => item.rows.find((r) => r.c === c);
  const fig = row('figure') ?? row('img');
  const tags = row('tags')?.items ?? [];
  const tag = (k) => tags.find((t) => t.k === k)?.t;
  const texts = item.rows.filter((r) => r.c === 'text');
  const where = row('where');
  const figures = row('figures')?.items ?? [];
  const kv = row('kv')?.items ?? [];
  const fx = row('fx')?.items ?? [];
  const traits = row('traits')?.items ?? [];
  const dl = item.dialogue ?? { lines: 0, banter: [], remarks: [], quests: [], places: [] };
  const kicker = [tag('Role'), tag('From')].filter(Boolean).join(' · ');
  const marks = tags.filter((t) => !['Role', 'From'].includes(t.k));

  return (
    <article className="codex__page" id={item.id} role="tabpanel" aria-label={item.name}>
      <div className="codex__paper" id="codex-page">
        <div className="codex__spread">
          {/* Left page: who they are */}
          <div className="codex__leaf codex__leaf--left">
            <header className="codex__title">
              {kicker && <p className="codex__kicker">{kicker}</p>}
              <h2>{item.name}</h2>
              {dl.lines > 0 && (
                <p className="codex__lines">
                  <b>{nf.format(dl.lines)}</b> voiced lines
                </p>
              )}
            </header>
            <figure className="codex__figure">{fig && <img src={url(fig.src)} alt={fig.alt ?? item.name} decoding="async" />}</figure>
            {marks.length > 0 && (
              <ul className="codex__marks">
                {marks.map((t) => (
                  <li key={t.k} className={t.k === 'Romance' ? 'is-gold' : undefined}>
                    {t.k === 'Romance' ? <Icon name="heart" size={15} /> : <i className="codex__diamond" />}
                    {t.t}
                  </li>
                ))}
              </ul>
            )}
            {texts.map((r, k) => (
              <p className="codex__lore" key={k}>
                <Inline>{r.t}</Inline>
              </p>
            ))}
            {where && (
              <p className="codex__where">
                <Icon name="pin" size={16} />
                <span>
                  <b>Where</b> <Inline>{where.t}</Inline>
                </span>
              </p>
            )}
          </div>

          {/* Right page: the key */}
          <div className="codex__leaf codex__leaf--right">
            {(figures.length > 0 || kv.length > 0) && (
              <section className="codex__sec">
                <h3>At a glance</h3>
                {figures.length > 0 && (
                  <dl className="codex__figures">
                    {figures.map((f) => (
                      <div key={f.k}>
                        <dt>{f.k}</dt>
                        <dd>{f.t}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {kv.length > 0 && (
                  <dl className="codex__kv">
                    {kv.map((f) => (
                      <div key={f.k}>
                        <dt>{f.k}</dt>
                        <dd>
                          <Inline>{f.t}</Inline>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            )}

            <Commentary quests={dl.quests} name={item.name} />
            <Company2 dl={dl} who={who} byName={byName} pick={pick} name={item.name} />

            {dl.places.length > 0 && (
              <section className="codex__sec">
                <h3>Places they react to</h3>
                <ul className="codex__places">
                  {dl.places.map((p) => (
                    <li key={p.name}>
                      <i className="codex__diamond" />
                      {p.name}
                      <small>{p.lines}</small>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>

        {(fx.length > 0 || traits.length > 0) && (
          <div className="codex__after">
            {fx.length > 0 && (
              <section className="codex__sec codex__notes">
                <h3>Notes</h3>
                <ul>
                  {fx.map((t, k) => (
                    <li key={k}>
                      <i className="codex__diamond" />
                      <span>
                        <Inline>{t}</Inline>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {traits.length > 0 && <Journal traits={traits} />}
          </div>
        )}

        <nav className="codex__turn" aria-label="Pages">
          <button type="button" onClick={() => step(-1)}>
            <Icon name="arrow" size={16} className="is-back" />
            <span>
              <small>Previous</small>
              {prev.name}
            </span>
          </button>
          <button type="button" onClick={() => step(1)}>
            <span>
              <small>Next</small>
              {next.name}
            </span>
            <Icon name="arrow" size={16} />
          </button>
        </nav>
      </div>
    </article>
  );
}

/** The questlines they comment on, as a key: an icon, the questline, and up to three lit diamonds; open one for its quests. */
function Commentary({ quests, name }) {
  const by = new Map(quests.map((q) => [q.line, q]));
  const shown = QUESTLINES.filter((q) => !q.optional || by.has(q.line));
  if (!quests.length) {
    return (
      <section className="codex__sec">
        <h3>Quest commentary</h3>
        <p className="codex__none">{name} has no lines about other quests: their mod is a story of its own.</p>
      </section>
    );
  }
  return (
    <section className="codex__sec">
      <h3>Quest commentary</h3>
      <ul className="codex__key">
        {shown.map((q) => {
          const d = by.get(q.line);
          const lv = level(d?.n ?? 0);
          const head = (
            <>
              <Icon name={q.icon} size={20} />
              <span className="codex__keyname">{q.label ?? q.line}</span>
              <span className="codex__pips" title={LEVELS[lv]} aria-label={`${LEVELS[lv]}${d ? `: ${d.n} lines` : ''}`}>
                {[1, 2, 3].map((p) => (
                  <i key={p} className={`codex__diamond${p <= lv ? ' is-lit' : ''}`} />
                ))}
              </span>
            </>
          );
          return (
            <li key={q.line} className={d ? undefined : 'is-none'}>
              {d ? (
                <details>
                  <summary>{head}</summary>
                  <ul className="codex__quests">
                    {d.quests.map((x, k) => (
                      <li key={k}>
                        {x.name} <small>{x.n}</small>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : (
                <div className="codex__keyrow">{head}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Who they talk with (banter), who they have lines about, and who has lines about them. */
function Company2({ dl, who, byName, pick, name }) {
  const by = dl.remarks.filter((r) => r.dir === 'by');
  const about = dl.remarks.filter((r) => r.dir === 'about');
  const person = (n, count, unit) => {
    const own = byName.get(n);
    const p = who.get(n);
    const inner = (
      <>
        {p?.head && <img src={url(p.head)} alt="" width="160" height="160" loading="lazy" decoding="async" />}
        <span>
          {n}
          <small>
            {count} {count === 1 ? unit : `${unit}s`}
          </small>
        </span>
      </>
    );
    return own ? (
      <button type="button" className="codex__who is-own" onClick={() => pick(own.id, { scroll: true })}>
        {inner}
      </button>
    ) : (
      <a className="codex__who" href={p?.href}>
        {inner}
      </a>
    );
  };
  return (
    <section className="codex__sec">
      <h3>Company</h3>
      {dl.banter.length ? (
        <>
          <p className="codex__sub">Has conversations with</p>
          <ul className="codex__people">
            {dl.banter.map((b) => (
              <li key={b.name}>{person(b.name, b.scenes, 'scene')}</li>
            ))}
          </ul>
        </>
      ) : (
        <p className="codex__none">{name} has no conversations with other followers.</p>
      )}
      {by.length > 0 && (
        <>
          <p className="codex__sub">Has lines to or about</p>
          <ul className="codex__people codex__people--small">
            {by.map((r) => (
              <li key={r.name}>{person(r.name, r.lines, 'line')}</li>
            ))}
          </ul>
        </>
      )}
      {about.length > 0 && (
        <>
          <p className="codex__sub">Others with lines about {name.split(' ')[0]}</p>
          <ul className="codex__people codex__people--small">
            {about.map((r) => (
              <li key={r.name}>{person(r.name, r.lines, 'line')}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Their quests, as journal entries. What the quest leads to (its bold text) is hidden until clicked. */
function Journal({ traits }) {
  return (
    <section className="codex__sec codex__journal">
      <h3>Journal</h3>
      <p className="codex__sub">Outcomes are hidden: click one to read it.</p>
      <ol>
        {traits.map((t, k) => (
          <li key={t.name}>
            <details open={k === 0}>
              <summary>
                <span className="codex__qn">{String(k + 1).padStart(2, '0')}</span>
                <span className="codex__qt">{t.name}</span>
                <Icon name="down" size={15} />
              </summary>
              <p>
                {t.t
                  .split(/(\*\*[^*]+\*\*)/)
                  .map((part, j) => (part.startsWith('**') ? <Spoiler key={j}>{part.slice(2, -2)}</Spoiler> : <Inline key={j}>{part}</Inline>))}
              </p>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Spoiler({ children }) {
  const [open, setOpen] = useState(false);
  return (
    <button type="button" className={`codex__spoiler${open ? ' is-open' : ''}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
      {!open && <span className="sr-only">Spoiler, show: </span>}
      <span className="codex__spoiltext">{children}</span>
    </button>
  );
}
