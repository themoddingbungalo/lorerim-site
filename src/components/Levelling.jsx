import { useMemo, useState } from 'react';
import { Inline } from './Browser.jsx';
import { url } from '../config.js';
import races from '../../content/game/races.json';

/**
 * Skills & Levelling's two set pieces, both fed by the guide's JSON:
 * - LevelUp (`levelup`): the level-up screen as a header: an XP bar that fills, the three attributes to
 *   choose from, and what else each level brings.
 * - Planner (`planner`): spend one level's skill points, at the real costs, caps and limits.
 */

const ATTR_CLASS = { health: 'hp', magicka: 'mp', stamina: 'sp' };

export function LevelUp({ data }) {
  return (
    <section className="lvlup" aria-label={data.title}>
      <div className="lvlup__xp" aria-hidden="true">
        <span className="lvlup__xp-label">{data.xpLabel}</span>
        <span className="lvlup__bar">
          <i />
        </span>
      </div>
      <p className="lvlup__title">
        <span aria-hidden="true">◆</span>
        {data.title}
        <span aria-hidden="true">◆</span>
      </p>
      <p className="lvlup__choose">{data.choose}</p>
      <ul className="lvlup__attrs">
        {data.attributes.map((a) => (
          <li key={a.id} className={`lvlup__attr lvlup__attr--${ATTR_CLASS[a.id] ?? a.id}`}>
            <span className="lvlup__name">{a.name}</span>
            <b>+{a.gain}</b>
            <span className="lvlup__meter" aria-hidden="true" />
          </li>
        ))}
      </ul>
      <ul className="lvlup__also">
        {data.also.map((x) => (
          <li key={x.t}>
            <b>{x.k}</b>
            <span>
              <Inline>{x.t}</Inline>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Skill points to raise a skill from `v` to `v + 1`. */
const costAt = (costs, v) => costs.reduce((c, [from, n]) => (v >= from ? n : c), costs[0][1]);
/** Total points to raise a skill from `from` by `n`. */
const costOf = (costs, from, n) => Array.from({ length: n }, (_, i) => costAt(costs, from + i)).reduce((a, b) => a + b, 0);

const PLAYABLE = races.races.filter((r) => r.id !== 'none' && Object.values(r.startingSkills || {}).some((v) => v > 0));

export function Planner({ data }) {
  const skills = useMemo(() => data.groups.flatMap((g) => g.skills), [data]);
  const fresh = (race) => Object.fromEntries(skills.map((s) => [s.id, data.skillStart + (race?.startingSkills?.[s.id] ?? 0)]));
  const [level, setLevel] = useState(2);
  const [race, setRace] = useState('');
  const [base, setBase] = useState(() => fresh(null));
  const [plus, setPlus] = useState({});

  const cap = Math.min(data.max, data.cap.base + data.cap.perLevel * level);
  const spent = skills.reduce((sum, s) => sum + costOf(data.costs, base[s.id], plus[s.id] ?? 0), 0);
  const left = data.points - spent;

  // Why a skill can't go up one more, or null if it can.
  const blocked = (s) => {
    const v = base[s.id] + (plus[s.id] ?? 0);
    if (v >= data.max) return `Max ${data.max}`;
    if (v >= cap) return `At the cap`;
    if ((plus[s.id] ?? 0) >= data.perSkill) return `+${data.perSkill} this level`;
    if (costAt(data.costs, v) > left) return 'Not enough points';
    return null;
  };

  const raise = (id, d) => setPlus((p) => ({ ...p, [id]: Math.max(0, (p[id] ?? 0) + d) }));
  const setSkill = (id, raw) => {
    const v = Math.max(0, Math.min(data.max, Number.parseInt(raw, 10) || 0));
    setBase((b) => ({ ...b, [id]: v }));
    setPlus((p) => ({ ...p, [id]: 0 }));
  };
  const chooseLevel = (n) => {
    const l = Math.max(2, Math.min(data.maxLevel, n || 2));
    setLevel(l);
    // A lower cap takes back the raises above it.
    const c = Math.min(data.max, data.cap.base + data.cap.perLevel * l);
    setPlus((p) => Object.fromEntries(Object.entries(p).map(([id, n]) => [id, Math.max(0, Math.min(n, c - base[id]))])));
  };
  const chooseRace = (id) => {
    setRace(id);
    setBase(fresh(PLAYABLE.find((r) => r.id === id)));
    setPlus({});
  };

  return (
    <section className="planner" aria-labelledby="planner-title">
      <header className="planner__head">
        <div>
          <h3 id="planner-title">{data.title}</h3>
          <p>
            <Inline>{data.intro}</Inline>
          </p>
        </div>
        <div className="planner__controls">
          <label className="planner__field">
            <span>Reaching level</span>
            <span className="planner__step">
              <button type="button" onClick={() => chooseLevel(level - 1)} disabled={level <= 2} aria-label="Lower level">
                −
              </button>
              <input type="number" min="2" max={data.maxLevel} value={level} onChange={(e) => chooseLevel(Number(e.target.value))} />
              <button type="button" onClick={() => chooseLevel(level + 1)} disabled={level >= data.maxLevel} aria-label="Higher level">
                +
              </button>
            </span>
          </label>
          <label className="planner__field">
            <span>Starting skills</span>
            <select value={race} onChange={(e) => chooseRace(e.target.value)}>
              <option value="">All at {data.skillStart}</option>
              {PLAYABLE.map((r) => (
                <option key={r.id} value={r.id}>
                  A new {r.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="planner__reset" onClick={() => setPlus({})} disabled={!spent}>
            Reset points
          </button>
        </div>
      </header>

      <div className="planner__pool" aria-live="polite">
        <p>
          <b>{left}</b> of {data.points} skill points left
          <span>Skill cap at level {level}: {cap}</span>
        </p>
        <span className="planner__pips" aria-hidden="true">
          {Array.from({ length: data.points }, (_, i) => (
            <i key={i} className={i < left ? 'is-left' : ''} />
          ))}
        </span>
      </div>

      <div className="planner__groups">
        {data.groups.map((g) => (
          <div className="planner__group" key={g.title}>
            <p className="planner__cols">
              <span>{g.title}</span>
              <span>Now</span>
              <span>After</span>
            </p>
            <ul>
              {g.skills.map((s) => {
                const n = plus[s.id] ?? 0;
                const v = base[s.id];
                const why = blocked(s);
                return (
                  <li key={s.id} className={n ? 'is-raised' : ''}>
                    <span className="planner__skill">{s.name}</span>
                    <input
                      className="planner__now"
                      type="number"
                      min="0"
                      max={data.max}
                      value={v}
                      onChange={(e) => setSkill(s.id, e.target.value)}
                      aria-label={`${s.name} now`}
                    />
                    <span className="planner__step">
                      <button type="button" onClick={() => raise(s.id, -1)} disabled={!n} aria-label={`Lower ${s.name}`}>
                        −
                      </button>
                      <output aria-label={`${s.name} after this level`}>{v + n}</output>
                      <button type="button" onClick={() => raise(s.id, 1)} disabled={!!why} aria-label={`Raise ${s.name}`} title={why ?? undefined}>
                        +
                      </button>
                    </span>
                    <small className="planner__next">{why ?? `next +1: ${costAt(data.costs, v + n)}`}</small>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The kill XP tiers (`bestiary`): each tier's XP beside the creatures worth it, pictured from the list's bestiary. */
export function Bestiary({ data }) {
  return (
    <figure className="bestiary">
      <ol>
        {data.tiers.map((t) => (
          <li key={t.xp} className="bestiary__tier">
            <p className="bestiary__xp">
              <b>{t.xp}</b>
              <span>XP</span>
            </p>
            <ul>
              {t.foes.map((f) => (
                <li key={f.name}>
                  <img src={url(f.img)} alt="" loading="lazy" decoding="async" />
                  <span>{f.name}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {data.note && <figcaption>{data.note}</figcaption>}
    </figure>
  );
}
