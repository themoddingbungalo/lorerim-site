import { useState } from 'react';
import { LINKS } from '../config.js';
import { REQUIREMENTS as R } from '../content/home.js';
import Icon, { Key } from './Icons.jsx';
import Reveal, { Count, Rise, useInView } from './Reveal.jsx';

/** Laid out like one of Norden's inventory menus: a list panel, a detail panel, key hints below. */
export default function Requirements() {
  const [tab, setTab] = useState(R.profiles[0].id);
  const profile = R.profiles.find((p) => p.id === tab);
  const [barRef, barSeen] = useInView();

  return (
    <section className="reqs" id="requirements">
      <div className="wrap">
        <Reveal kind="fade" className="kicker">
          {R.kicker}
        </Reveal>
        <Rise text={R.title} className="section-title" />
        {R.body.map((text, i) => (
          <Reveal as="p" className="reqs__lead" delay={100} key={i}>
            {text}
          </Reveal>
        ))}

        <div className="reqs__grid">
          <Reveal kind="left" className="panel">
            <header className="panel__head">
              <Icon name="menu" size={16} />
              <span>Essentials</span>
              <small>Any profile</small>
            </header>
            <ul className="list">
              {R.essentials.map((item, i) => (
                <li className="list__row" key={item.name} style={{ '--i': i }}>
                  <i className="list__mark" />
                  <span className="list__name">{item.name}</span>
                  <span className="list__note">{item.note}</span>
                </li>
              ))}
            </ul>
            <div className="storage" ref={barRef}>
              <div className="storage__head">
                <span>Storage</span>
                <b>
                  <Count to={R.storage.total} suffix=" GB" />
                </b>
              </div>
              <div className={`storage__bar ${barSeen ? 'is-in' : ''}`}>
                {R.storage.parts.map((part, i) => (
                  <span key={part.label} style={{ flexGrow: part.size, '--i': i }} />
                ))}
              </div>
              <ul className="storage__legend">
                {R.storage.parts.map((part) => (
                  <li key={part.label}>
                    <b>{part.size} GB</b> {part.label.toLowerCase()} <em>({part.note})</em>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal kind="right" delay={120} className="panel">
            <header className="panel__head">
              <Icon name="menu" size={16} />
              <span>Recommended</span>
              <small>1440p</small>
            </header>
            <div className="tabs" role="tablist" aria-label="Profile">
              {R.profiles.map((p) => (
                <button
                  key={p.id}
                  role="tab"
                  aria-selected={p.id === tab}
                  className={`tabs__tab ${p.id === tab ? 'is-active' : ''}`}
                  onClick={() => setTab(p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <div className="specs" key={profile.id} role="tabpanel">
              <p className="specs__blurb">{profile.blurb}</p>
              <dl>
                {profile.specs.map(([k, v], i) => (
                  <div key={k} style={{ '--i': i }}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="panel__foot">Saves are not compatible between profiles.</p>
          </Reveal>
        </div>

        <Reveal kind="fade" delay={200} className="hints">
          <a href={LINKS.readme}>
            <Key>Enter</Key> Full install guide
          </a>
          <a href={LINKS.faq} target="_blank" rel="noreferrer">
            <Key>F</Key> FAQs
          </a>
          <a href={LINKS.discord} target="_blank" rel="noreferrer">
            <Key>D</Key> Get support on Discord
          </a>
        </Reveal>
      </div>
    </section>
  );
}
