import { LINKS, url } from '../config.js';
import { SUPPORT } from '../support/docs.js';
import Footer from '../components/Footer.jsx';
import Icon, { Key } from '../components/Icons.jsx';
import Nav from '../components/Nav.jsx';
import Reveal from '../components/Reveal.jsx';
import Doc from './Doc.jsx';

// Every content/support/<id>.md, keyed by id.
const files = import.meta.glob('../../content/support/*.md', { query: '?raw', import: 'default', eager: true });
const SOURCE = Object.fromEntries(Object.entries(files).map(([path, text]) => [path.match(/([^/]+)\.md$/)[1], text]));

const href = (id) => url(`support/${id}/`);

// The picture behind the header of the hub and of every support page.
const BG = 'img/support.webp';

/** The hub: one card per support page. */
function Hub() {
  return (
    <>
      <Nav current="Support" />
      <header className="doc-head doc-head--bg" style={{ '--doc-bg': `url(${url(BG)})` }}>
        <div className="wrap">
          <p className="kicker">Help</p>
          <h1>Support</h1>
          <p className="lead">
            Something not working? Most problems are answered on one of these pages. If yours is not, the Discord has
            a support channel for the list.
          </p>
        </div>
      </header>

      <main className="wrap hub">
        <ul className="hub__grid">
          {SUPPORT.map((doc, i) => (
            <Reveal as="li" delay={i * 70} key={doc.id}>
              <a className="card" href={href(doc.id)}>
                <span className="card__n">{String(i + 1).padStart(2, '0')}</span>
                <span className="card__icon">
                  <Icon name={doc.icon} size={26} />
                </span>
                <h2>{doc.title}</h2>
                <p>{doc.desc}</p>
                <span className="card__go">
                  Open <Icon name="arrow" size={16} />
                </span>
              </a>
            </Reveal>
          ))}
        </ul>

        <Reveal className="hub__cta">
          <div>
            <h2>Still stuck?</h2>
            <p>
              Read the <a href={LINKS.readme}>ReadMe</a> first, then ask in the support channel on Discord. Say which
              profile you play on and what you changed, if anything.
            </p>
          </div>
          <a className="btn btn--solid" href={LINKS.discord} target="_blank" rel="noreferrer">
            <span>Join the Discord</span>
            <Icon name="out" size={16} />
          </a>
        </Reveal>

        <div className="hints">
          <a href={LINKS.readme}>
            <Key>R</Key> ReadMe
          </a>
          <a href={LINKS.home}>
            <Key>Esc</Key> Back to home
          </a>
        </div>
      </main>
      <Footer />
    </>
  );
}

/** `doc` is the page id from the HTML file's data-doc attribute; without one this is the hub. */
export default function Support({ doc }) {
  const i = SUPPORT.findIndex((d) => d.id === doc);
  if (i < 0 || !SOURCE[doc]) return <Hub />;
  const meta = SUPPORT[i];
  const link = (d) => d && { label: d.title, href: href(d.id) };
  return (
    <Doc
      source={SOURCE[doc]}
      nav="Support"
      kicker={meta.title}
      bg={BG}
      crumb={{ label: 'Support', href: LINKS.support }}
      group={{
        title: 'Support',
        items: SUPPORT.map((d) => ({ label: d.title, href: href(d.id), current: d.id === doc })),
      }}
      pager={{ prev: link(SUPPORT[i - 1]), next: link(SUPPORT[i + 1]) }}
      folds
      search={meta.search}
      hints={[{ key: 'R', label: 'ReadMe', href: LINKS.readme }]}
    />
  );
}
