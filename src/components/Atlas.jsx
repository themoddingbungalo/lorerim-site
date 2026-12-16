import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import Icon from './Icons.jsx';
import Md, { headings, slugify } from './Md.jsx';
import MapView from './MapView.jsx';
import Journal from './Journal.jsx';
import { url } from '../config.js';
import { Inline } from './Browser.jsx';

/**
 * An atlas of lands (New Lands). `data` is
 *   { gatewayTitle, gatewayHint, maps: [map], lands: [land] }
 * where a map is MapView's { id, src, small, w, h, alt, credit } and a land is
 *   { id, title, mod, tagline, image, sum, map, start: { reqs, t }, gateway: { name, t, at, map }, pins: [pin], body }
 * (markdown in sum, start.t, gateway.t, pin.t and body). A pin is { id, name, kind, t, at: [x%, y%] }.
 * At the top, the gateway map: one pin per land where the way there begins (on the map its `gateway.map`
 * names); a pin's Open button chooses the land shown. The address follows (#<land id>), and #<pin id> shows that
 * pin's land with the pin chosen. The contents bar lists the gateway map, then the chosen land's own sections. The land: its "Getting there" panel, its own map with its pins, and
 * its quests in a journal (`journal`: Journal.jsx's { groups }), then the notes that are not quests (body:
 * tips, things to know). `rewards` ([{ name, type, quest, t, href }]) are drawn as an inventory, filtered by type, each
 * linked to the quest that gives it (`quest`, an id in the journal) or another guide (`href`); `changes` ([{ op, tag, mod, t }])
 * as a changelog of what LoreRim does to the land: op "+" added, "-" removed, "~" changed.
 */

const hashId = () => decodeURIComponent(location.hash.slice(1));
const motion = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

/** The land an id points at: the land, one of its pins, or its gateway pin. */
const landOf = (data, id) =>
  data.lands.find(
    (l) =>
      l.id === id ||
      `to-${l.id}` === id ||
      ['getting', 'map', 'quests', 'rewards', 'changes'].some((x) => id === `${l.id}-${x}`) ||
      l.pins?.some((p) => p.id === id) ||
      l.journal?.groups.some((g) => g.id === id || g.quests.some((q) => q.id === id)),
  )?.id ?? null;

/** The land on show, kept in step with the address. Returns [land id, choose]. */
export function useAtlas(data) {
  const [land, setLand] = useState(() => landOf(data, hashId()) ?? data.lands[0].id);
  useEffect(() => {
    const follow = () => {
      const l = landOf(data, hashId());
      if (l) flushSync(() => setLand(l));
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, [data]);
  const choose = (id, scroll) => {
    history.pushState(null, '', `#${id}`);
    flushSync(() => setLand(id));
    if (scroll) document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: motion() });
  };
  return [land, choose];
}

/** Contents bar: the gateway map, then the land on show and its own sections (getting there, its map, its walkthrough's headings). */
export const atlasToc = (data, land) => {
  const l = data.lands.find((x) => x.id === land) ?? data.lands[0];
  return [
    { level: 2, text: data.gatewayTitle, id: slugify(data.gatewayTitle) },
    { level: 2, text: l.title, id: l.id },
    { level: 2, text: 'Getting there', id: `${l.id}-getting` },
    ...(l.pins?.length ? [{ level: 2, text: 'The map', id: `${l.id}-map` }] : []),
    ...(l.journal ? [{ level: 2, text: 'Quests', id: `${l.id}-quests` }] : []),
    ...(l.rewards?.length ? [{ level: 2, text: 'Rewards', id: `${l.id}-rewards` }] : []),
    ...(l.changes?.length ? [{ level: 2, text: 'In LoreRim', id: `${l.id}-changes` }] : []),
    ...headings(l.body).map((h) => ({ ...h, level: 2 })),
  ];
};

const mapsBy = (data, ids) => data.maps.filter((m) => ids.includes(m.id));

export default function Atlas({ data, land, choose }) {
  const shown = data.lands.find((l) => l.id === land) ?? data.lands[0];
  const gateMaps = mapsBy(data, [...new Set(data.lands.map((l) => l.gateway?.map).filter(Boolean))]);
  const [gateMap, setGateMap] = useState(gateMaps[0]?.id);
  const [landMap, setLandMap] = useState(null);
  const gateways = data.lands.filter((l) => l.gateway?.at).map((l) => ({ id: `to-${l.id}`, name: l.title, at: l.gateway.at, map: l.gateway.map, land: l }));
  const landMaps = mapsBy(data, [shown.map]);

  return (
    <div className="atlas">
      {gateMaps.length > 0 && (
        <section className="atlas__gates" aria-labelledby={slugify(data.gatewayTitle)}>
          <h2 id={slugify(data.gatewayTitle)} className="atlas__h">
            {data.gatewayTitle}
          </h2>
          <MapView
            maps={gateMaps}
            mapId={gateMap}
            setMapId={setGateMap}
            hint={data.gatewayHint}
            categories={[{ title: 'Gateways', items: gateways }]}
            match={() => true}
            card={(it) => (
              <div className="atlas__gw">
                <p className="atlas__kicker">The way to {it.land.title}</p>
                <h3>{it.land.gateway.name}</h3>
                <Md>{it.land.gateway.t}</Md>
                <p className="atlas__tagline">{it.land.tagline}</p>
                <button type="button" className="atlas__open" onClick={() => choose(it.land.id, true)}>
                  Open {it.land.title} <Icon name="arrow" size={16} />
                </button>
              </div>
            )}
          />
        </section>
      )}

      <article className="atlas__land" aria-labelledby={shown.id}>
        <header className="atlas__head">
          <h2 id={shown.id}>{shown.title}</h2>
          <p className="atlas__mod">{shown.mod}</p>
        </header>

        <div className="atlas__intro">
          <div className="atlas__sum">
            <Md>{shown.sum}</Md>
          </div>
          {shown.image && <img className="atlas__shot" src={url(shown.image)} alt={shown.title} loading="lazy" decoding="async" />}
        </div>

        <section className="atlas__getting" aria-labelledby={`${shown.id}-getting`}>
          <h3 id={`${shown.id}-getting`} className="atlas__ph">
            Getting there
          </h3>
          {shown.gateway?.name && (
            <p className="atlas__gwline">
              <Icon name="pin" size={15} /> {shown.gateway.name}
            </p>
          )}
          {shown.start.reqs.length > 0 && (
            <ul className="qstart__reqs">
              {shown.start.reqs.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
          <Md>{shown.start.t}</Md>
        </section>

        {landMaps.length > 0 && shown.pins?.length > 0 && (
          <section className="atlas__map" aria-labelledby={`${shown.id}-map`}>
            <h3 id={`${shown.id}-map`} className="atlas__ph">
              The map
            </h3>
            <MapView
              key={shown.id}
              maps={landMaps}
              mapId={landMap ?? landMaps[0].id}
              setMapId={setLandMap}
              hint="Choose a pin to see what's there."
              categories={[{ title: shown.title, items: shown.pins }]}
              match={() => true}
              card={(p) => (
                <div className="atlas__pin">
                  {p.kind && <p className="atlas__kicker">{p.kind}</p>}
                  <h4>{p.name}</h4>
                  {p.t && <Md>{p.t}</Md>}
                </div>
              )}
            />
          </section>
        )}

        {shown.journal && (
          <section className="atlas__quests" aria-labelledby={`${shown.id}-quests`}>
            <h3 id={`${shown.id}-quests`} className="atlas__ph">
              Quests
            </h3>
            <Journal key={shown.id} data={{ listTitle: 'Quests', levelBar: false, ...shown.journal }} />
          </section>
        )}

        {shown.rewards?.length > 0 && <Rewards land={shown} />}
        {shown.changes?.length > 0 && <Changes land={shown} />}

        {shown.body && (
          <div className="atlas__body">
            <Md>{shown.body}</Md>
          </div>
        )}
      </article>
    </div>
  );
}

const OPS = { '+': ['added', 'Added'], '-': ['removed', 'Removed'], '~': ['changed', 'Changed'] };

/** A land's rewards as an inventory: a card per item, filtered by type. */
function Rewards({ land }) {
  const [type, setType] = useState('all');
  const types = [...new Set(land.rewards.map((r) => r.type))];
  const quests = new Map(land.journal?.groups.flatMap((g) => g.quests.map((q) => [q.id, q.name])) ?? []);
  const shown = land.rewards.filter((r) => type === 'all' || r.type === type);
  return (
    <section className="atlas__rewards" aria-labelledby={`${land.id}-rewards`}>
      <h3 id={`${land.id}-rewards`} className="atlas__ph">
        Rewards
      </h3>
      {types.length > 2 && (
        <div className="loot__filters" role="group" aria-label="Show rewards by type">
          {['all', ...types].map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}>
              {t === 'all' ? 'All' : t} <span>{t === 'all' ? land.rewards.length : land.rewards.filter((r) => r.type === t).length}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="loot">
        {shown.map((r) => (
          <li key={r.name} className="loot__item">
            <span className="loot__type">{r.type}</span>
            <b className="loot__name">{r.name}</b>
            {r.t && (
              <span className="loot__t">
                <Inline>{r.t}</Inline>
              </span>
            )}
            {r.quest && quests.has(r.quest) && (
              <a className="loot__from" href={`#${r.quest}`}>
                From {quests.get(r.quest)} <Icon name="arrow" size={13} />
              </a>
            )}
            {r.href && (
              <a className="loot__from" href={url(r.href)}>
                {r.type === 'Home' ? 'In Player Homes' : r.type === 'Follower' ? 'In Followers' : 'More'} <Icon name="arrow" size={13} />
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What LoreRim does to a land, as a changelog: added, removed, changed, each with what it touches and the mod. */
function Changes({ land }) {
  return (
    <section className="atlas__changes" aria-labelledby={`${land.id}-changes`}>
      <h3 id={`${land.id}-changes`} className="atlas__ph">
        In LoreRim
      </h3>
      <ul className="clog">
        {land.changes.map((c, i) => (
          <li key={i} className={`clog__row clog--${OPS[c.op][0]}`}>
            <span className="clog__op" title={OPS[c.op][1]} aria-label={OPS[c.op][1]}>
              {c.op === '-' ? '−' : c.op}
            </span>
            <span className="clog__tag">{c.tag}</span>
            <span className="clog__t">
              <Inline>{c.t}</Inline>
              <small className="clog__mod">{c.mod}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
