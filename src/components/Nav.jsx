import { useEffect, useState } from 'react';
import manifest from '../../content/game/manifest.json';
import { LINKS, NAV, url } from '../config.js';
import { onScroll } from '../lib/scroll.js';
import Emblem from './Emblem.jsx';
import Icon from './Icons.jsx';
import NavMenu from './NavMenu.jsx';
import NavSearch from './NavSearch.jsx';

/** The list version the game data was imported from, shown beside the logo. */
const { version } = manifest;

/** solidAt(viewportHeight): scroll distance at which the bar turns solid (default 40px). */
export default function Nav({ current, solidAt }) {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => onScroll((y, vh) => setSolid(y > (solidAt ? solidAt(vh) : 40))), [solidAt]);

  useEffect(() => {
    document.body.classList.toggle('no-scroll', open);
    return () => document.body.classList.remove('no-scroll');
  }, [open]);

  return (
    <nav className={`nav ${solid || open ? 'nav--solid' : ''} ${open ? 'nav--open' : ''}`} aria-label="Main">
      <div className="nav__id">
        <a className="nav__brand" href={LINKS.home} aria-label="LoreRim home">
          <Emblem core="lr" />
          <img className="nav__wordmark" src={url('img/wordmark-sm.webp')} alt="" width="360" height="99" />
        </a>
        <span className="nav__version" title={`The guides show data from LoreRim ${version}`}>
          v{version}
        </span>
      </div>

      <NavSearch onOpen={() => setOpen(false)} />

      <ul className="nav__links">
        {NAV.map((item) =>
          item.menu ? (
            <NavMenu key={item.label} label={item.label} href={item.href} current={current === item.label} />
          ) : (
          <li key={item.label}>
            <a
              href={item.href}
              className={current === item.label ? 'is-current' : ''}
              aria-current={current === item.label ? 'page' : undefined}
              {...(item.external ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              {item.label}
            </a>
          </li>
          )
        )}
        <li className="nav__cta">
          <a className="btn btn--small" href={LINKS.discord} target="_blank" rel="noreferrer">
            Discord
          </a>
        </li>
      </ul>

      <button className="nav__toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
        <Icon name={open ? 'close' : 'menu'} size={22} />
      </button>
    </nav>
  );
}
