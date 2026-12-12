import { LINKS, NAV } from '../config.js';
import Emblem from './Emblem.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <a className="footer__brand" href={LINKS.home}>
          <Emblem />
          <span>LoreRim</span>
        </a>
        <ul className="footer__links">
          {NAV.map((item) => (
            <li key={item.label}>
              <a href={item.href} {...(item.external ? { target: '_blank', rel: 'noreferrer' } : {})}>
                {item.label}
              </a>
            </li>
          ))}
          <li>
            <a href={LINKS.discord} target="_blank" rel="noreferrer">
              Discord
            </a>
          </li>
        </ul>
        <p className="footer__note">
          LoreRim is a fan-made modlist and is not affiliated with Bethesda Softworks. The Elder Scrolls and Skyrim
          are trademarks of their respective owners. Interface styling after Norden UI by Nithog.
        </p>
      </div>
    </footer>
  );
}
