import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icons.jsx';

const UNIT = 21; // px per grid cell, less for the widest trees so they fit the column
const FIT = 780;
const PAD = { x: 56, top: 22, bottom: 40 };
const R = 7; // half the diamond's diagonal

/** A name broken into at most two lines, so labels stay narrow under their nodes. */
function lines(name) {
  if (name.length <= 13 || !name.includes(' ')) return [name];
  const words = name.split(' ');
  let best = 1;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ').length;
    const bestA = words.slice(0, best).join(' ').length;
    if (Math.abs(a - name.length / 2) < Math.abs(bestA - name.length / 2)) best = i;
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

/**
 * A perk tree as a constellation: `tree` is { nodes: [{ id, name, x, y, ranks }], edges: [{ from, to, any }] }.
 * Selecting a node lights the path of perks leading to it and shows the perk in a bar that stays at
 * the bottom of the screen while the diagram is in view; `detail(id)` returns that bar's content.
 * The selected perk is kept in the address (#perk-id), so a link to a perk (the nav search, a
 * "Requires" link in the bar) selects it and brings it into view.
 */
export default function PerkTree({ tree, title, detail }) {
  const [picked, setPicked] = useState(null);
  const { nodes, edges } = tree;
  const scroller = useRef(null);

  useEffect(() => {
    const ids = new Set(nodes.map((n) => n.id));
    const follow = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!ids.has(id)) return;
      setPicked(id);
      const node = document.getElementById(id);
      const box = scroller.current;
      if (!node || !box) return;
      // Centre the node in the sideways-scrolling box, then bring the tree onto the screen.
      const n = node.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      box.scrollLeft += n.left + n.width / 2 - (b.left + b.width / 2);
      node.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    follow();
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, [nodes]);

  const { at, width, height } = useMemo(() => {
    const xs = nodes.map((n) => n.x);
    const ys = nodes.map((n) => n.y);
    const x0 = Math.min(...xs);
    const y0 = Math.min(...ys);
    const span = Math.max(...xs) - x0;
    const ux = Math.max(17, Math.min(UNIT, FIT / span));
    return {
      at: Object.fromEntries(nodes.map((n) => [n.id, { x: PAD.x + (n.x - x0) * ux, y: PAD.top + (n.y - y0) * UNIT }])),
      width: PAD.x * 2 + span * ux,
      height: PAD.top + PAD.bottom + (Math.max(...ys) - y0) * UNIT,
    };
  }, [nodes]);

  // The picked perk and everything that leads to it.
  const lit = useMemo(() => {
    const set = new Set();
    const walk = (id) => {
      if (set.has(id)) return;
      set.add(id);
      edges.filter((e) => e.to === id).forEach((e) => walk(e.from));
    };
    if (picked) walk(picked);
    return set;
  }, [picked, edges]);

  const pick = (id) => {
    const next = picked === id ? null : id;
    setPicked(next);
    // Keep the selection linkable without jumping the page.
    history.replaceState(null, '', next ? `#${next}` : location.pathname + location.search);
  };

  return (
    <div className="ptree">
      <div className="ptree__scroll" ref={scroller} tabIndex={0} role="group" aria-label={`${title} perk tree`}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          {edges.map((e) => {
            const a = at[e.from];
            const b = at[e.to];
            if (!a || !b) return null;
            const on = lit.has(e.from) && lit.has(e.to);
            return (
              <line
                key={`${e.from}>${e.to}`}
                className={`ptree__edge ${e.any ? 'ptree__edge--any' : ''} ${on ? 'is-lit' : ''}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
              />
            );
          })}
          {nodes.map((n) => {
            const p = at[n.id];
            const label = lines(n.name);
            return (
              <g
                key={n.id}
                id={n.id}
                className={`ptree__node ${lit.has(n.id) ? 'is-lit' : ''} ${picked === n.id ? 'is-picked' : ''}`}
                transform={`translate(${p.x} ${p.y})`}
                role="button"
                tabIndex={0}
                aria-pressed={picked === n.id}
                aria-label={n.ranks > 1 ? `${n.name}, ${n.ranks} ranks` : n.name}
                onClick={() => pick(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    pick(n.id);
                  }
                }}
              >
                <rect className="ptree__hit" x={-UNIT * 1.4} y={-R - 5} width={UNIT * 2.8} height={R * 2 + 10 + label.length * 12} />
                {n.ranks > 1 && <path className="ptree__ring" d={`M0 ${-R - 4}L${R + 4} 0 0 ${R + 4} ${-R - 4} 0z`} />}
                <path className="ptree__gem" d={`M0 ${-R}L${R} 0 0 ${R} ${-R} 0z`} />
                <text y={R + 14}>
                  {label.map((t, i) => (
                    <tspan x="0" dy={i ? 12 : 0} key={i}>
                      {t}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {picked ? (
        <aside className="ptree__detail" aria-live="polite">
          <button className="ptree__close" onClick={() => pick(picked)} aria-label="Close">
            <Icon name="close" size={16} />
          </button>
          {detail(picked)}
        </aside>
      ) : (
        <p className="ptree__hint">Select a perk to read it and light the path that leads to it.</p>
      )}
    </div>
  );
}
