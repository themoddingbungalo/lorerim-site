import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { url } from '../config.js';
import { reducedMotion } from '../lib/scroll.js';

/** **bold** and *italic* in the credit line. */
const inline = (t) =>
  t.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((p, i) =>
    p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('*') ? <em key={i}>{p.slice(1, -1)}</em> : <Fragment key={i}>{p}</Fragment>
  );

/** Items closer than this (in % of the map's width) share one pin: the three Guardian Stones. */
const NEAR = 1.2;

/** The items with a place on map `id` (the first map when an item names none), grouped into pins. */
function pinsOf(categories, maps, id) {
  const pins = [];
  for (const c of categories)
    for (const item of c.items) {
      if (!item.at || (item.map ?? maps[0].id) !== id) continue;
      const [x, y] = item.at;
      const pin = pins.find((p) => Math.hypot(p.x - x, p.y - y) < NEAR);
      if (pin) pin.items.push(item);
      else pins.push({ x, y, items: [item] });
    }
  return pins;
}

/**
 * Which side each pin's label goes, so labels do not cover each other: the right (the left near the
 * map's right edge), else the other side, else none ('hide': shown on hover, focus or when chosen).
 * The chosen pin is placed first, so its label always shows. Measured from the rendered labels.
 */
function placeLabels(canvas, pins, key, current) {
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  const GAP = 4;
  const D = 9; // half a diamond
  const order = [...pins].sort((a, b) => (b === current) - (a === current) || a.y - b.y);
  const taken = pins.map((p) => ({ p, l: (p.x / 100) * W - D, r: (p.x / 100) * W + D, t: (p.y / 100) * H - D, b: (p.y / 100) * H + D }));
  const hits = (a, self) => taken.some((b) => b.p !== self && a.l < b.r + GAP && a.r > b.l - GAP && a.t < b.b && a.b > b.t);
  const out = {};
  for (const p of order) {
    const span = canvas.querySelector(`[data-pin="${CSS.escape(key(p))}"] span`);
    if (!span) continue;
    const w = span.offsetWidth;
    const h = span.offsetHeight;
    const x = (p.x / 100) * W;
    const y = (p.y / 100) * H;
    const box = (side) => (side === 'r' ? { l: x + D + 2, r: x + D + 2 + w } : { l: x - D - 2 - w, r: x - D - 2 });
    const fits = (side) => {
      const b = { ...box(side), t: y - h / 2, b: y + h / 2 };
      return b.l >= 0 && b.r <= W && !hits(b, p) && b;
    };
    const first = p.x > 75 ? 'l' : 'r';
    const second = first === 'r' ? 'l' : 'r';
    const side = fits(first) ? first : fits(second) ? second : p === current ? first : 'hide';
    out[key(p)] = side;
    if (side !== 'hide') taken.push({ ...box(side), t: y - h / 2, b: y + h / 2 });
  }
  return out;
}

const hashId = () => decodeURIComponent(location.hash.slice(1));

/**
 * The cards of a browser placed on maps (Standing Stones, Player Homes). `maps` is the data file's
 * [{ id, title, src, small, w, h, alt, credit }]; each item with `at: [x%, y%]` gets a pin on the
 * first map, or on the one its `map` names (a worldspace of its own: Solstheim, Wyrmstooth). `mapId`
 * is the map shown, chosen in the page's contents bar (Browser.jsx useMapView). Choosing a pin shows
 * its cards beside the map (below it on phones), drawn by `card`. Pins whose items do not `match` the
 * search fade. An address #<item id> chooses that item's pin (and the page shows its map).
 */
export default function MapView({ maps, mapId, setMapId, hint, categories, match, card }) {
  const all = maps.map((m) => ({ ...m, pins: pinsOf(categories, maps, m.id) }));
  const find = (id) => {
    for (const m of all) {
      const p = m.pins.find((p) => p.items.some((it) => it.id === id));
      if (p) return [m.id, p];
    }
    return null;
  };
  const [pin, setPin] = useState(() => find(hashId())?.[1] ?? null);

  useEffect(() => {
    const follow = () => {
      const hit = find(hashId());
      if (hit) {
        setMapId(hit[0]);
        setPin(hit[1]);
      }
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  });

  const map = all.find((m) => m.id === mapId) ?? all[0];
  const key = (p) => p.items.map((it) => it.id).join(' ');
  // The chosen pin, if it is on the map shown.
  const current = pin && map.pins.find((p) => key(p) === key(pin));

  const canvas = useRef(null);
  const [sides, setSides] = useState({});
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const place = () => setSides(placeLabels(el, map.pins, key, current));
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map.id, current && key(current), map.pins.map(key).join('|')]);

  const detail = useRef(null);
  const choose = (p) => {
    flushSync(() => setPin(p));
    // Phones put the card under the map: bring it up if it starts below the screen.
    const top = detail.current?.getBoundingClientRect().top;
    if (p && top > innerHeight * 0.8) detail.current.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  };

  return (
    <div className="mapview">
      <figure className="mapview__map">
        <div className={`mapview__scroll${map.h >= map.w ? ' mapview__scroll--tall' : ''}`} tabIndex={0} role="region" aria-label={map.alt}>
          <div className="mapview__canvas" ref={canvas} style={{ aspectRatio: `${map.w} / ${map.h}`, '--ar': map.w / map.h }}>
            <img
              key={map.id}
              src={url(map.src)}
              srcSet={map.small ? `${url(map.small)} ${map.w / 2}w, ${url(map.src)} ${map.w}w` : undefined}
              sizes="(max-width: 900px) 760px, 900px"
              alt={map.alt}
              width={map.w}
              height={map.h}
              decoding="async"
            />
            {map.pins.map((p) => {
              const picked = current === p;
              return (
                <button
                  type="button"
                  key={key(p)}
                  className={`mapview__pin mapview__pin--${sides[key(p)] ?? (p.x > 75 ? 'l' : 'r')}${picked ? ' is-on' : ''}${p.items.some(match) ? '' : ' is-dim'}`}
                  data-pin={key(p)}
                  title={p.items.map((it) => it.name).join(' · ')}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  aria-pressed={picked}
                  onClick={() => choose(picked ? null : p)}
                >
                  <i aria-hidden="true" />
                  <span>{p.items.map((it) => it.name).join(' · ')}</span>
                </button>
              );
            })}
          </div>
        </div>
        {map.credit && <figcaption>{inline(map.credit)}</figcaption>}
      </figure>

      <div className="mapview__detail" aria-live="polite" ref={detail}>
        {current ? (
          current.items.map((item) => <Fragment key={item.id}>{card(item)}</Fragment>)
        ) : (
          <p className="mapview__hint">{hint || 'Choose a pin on the map.'}</p>
        )}
      </div>
    </div>
  );
}
