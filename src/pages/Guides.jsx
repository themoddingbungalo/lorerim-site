import { LINKS, url } from '../config.js';
import { ALL_GUIDES, GUIDES, STARTING, groupPath } from '../guides/docs.js';
import Browser, { browserToc, useMapView, usePath } from '../components/Browser.jsx';
import Roster from '../components/Roster.jsx';
import Codex from '../components/Codex.jsx';
import Footer from '../components/Footer.jsx';
import Icon, { Key } from '../components/Icons.jsx';
import Nav from '../components/Nav.jsx';
import Reveal, { Rise } from '../components/Reveal.jsx';
import Doc from './Doc.jsx';
import Md, { headings, slugify } from '../components/Md.jsx';
import Timeline, { timelineToc, useTimeline } from '../components/Timeline.jsx';
import Journal from '../components/Journal.jsx';
import Atlas, { atlasToc, useAtlas } from '../components/Atlas.jsx';
import { Bestiary, LevelUp, Planner } from '../components/Levelling.jsx';

// A journal with a board above it (Creation Club) gets a contents bar: the board, then the journal.
const journalToc = (data) =>
  data.board ? [{ level: 2, text: data.board.title, id: data.board.id }, { level: 2, text: data.journalTitle ?? 'Journal', id: 'journal' }] : [];

// Every content/guides/<id>.md and <id>.json, keyed by id.
const md = import.meta.glob('../../content/guides/*.md', { query: '?raw', import: 'default', eager: true });
const json = import.meta.glob('../../content/guides/*.json', { import: 'default', eager: true });
const byId = (files) => Object.fromEntries(Object.entries(files).map(([path, v]) => [path.match(/([^/]+)\.\w+$/)[1], v]));
const SOURCE = byId(md);
const DATA = byId(json);

const PATHS = Object.fromEntries(ALL_GUIDES.map((g) => [g.id, g.path]));
const href = (id) => url(PATHS[id]);
const groupHref = (group) => url(groupPath(group));
// A guide with `hub: false` has no card on the hub or its group page (Starting a new game: its button is in the panel above).
const onHub = (g) => g.hub !== false;

/**
 * The hub: how a new game starts, then a row of picture cards per group.
 * With `only` (a group id) it is that group's page, /guides/<group>/: just its cards.
 */
function Hub({ only }) {
  const one = GUIDES.find((g) => g.id === only);
  const groups = one ? [one] : GUIDES;
  return (
    <>
      <Nav current="Guides" />
      <header className="doc-head">
        <div className="wrap">
          {one ? (
            <p className="kicker">
              <a href={LINKS.guides}>Guides</a>
            </p>
          ) : (
            <p className="kicker">Learn the list</p>
          )}
          <h1>{one ? one.title : 'Guides'}</h1>
          <p className="lead">
            {one
              ? one.desc
              : 'LoreRim changes nearly everything about Skyrim. These guides cover how your character is built, what has changed in the world, and where the new quests begin.'}
          </p>
        </div>
      </header>

      <main className="wrap hub">
        {(!one || one.id === 'character') && (
        <section className="start">
          <div>
            <Reveal kind="fade" className="kicker">
              New game
            </Reveal>
            <Rise text="Starting your game" className="start__title" />
            <Reveal as="p" delay={100}>
              Every new character goes through the same steps before leaving Helgen. Each choice has its own guide
              below.
            </Reveal>
            <Reveal delay={180}>
              <a className="btn btn--small" href={href('starting-a-new-game')}>
                <span>Read the guide</span>
                <Icon name="arrow" size={15} />
              </a>
            </Reveal>
          </div>
          <ol className="start__steps">
            {STARTING.map((step, i) => (
              <Reveal as="li" kind="left" delay={i * 70} key={i}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                {step}
              </Reveal>
            ))}
          </ol>
        </section>
        )}

        {groups.map((group) => (
          <section className="ggroup" key={group.id} id={group.id}>
            {!one && (
              <header>
                <Reveal kind="fade" className="kicker">
                  <a href={groupHref(group.id)}>{group.items.filter(onHub).length} guides</a>
                </Reveal>
                <Rise text={group.title} className="ggroup__title" />
                <Reveal as="p" delay={80}>
                  {group.desc}
                </Reveal>
              </header>
            )}
            <ul className="ggroup__grid">
              {group.items.filter(onHub).map((g, i) => (
                <Reveal as="li" delay={(i % 3) * 80} key={g.id}>
                  <a className={`gcard ${g.image ? '' : 'gcard--plain'}`} href={href(g.id)}>
                    <span className="gcard__media">
                      {g.image ? (
                        <img src={url(`img/guides/card-${g.id}.webp`)} alt="" loading="lazy" />
                      ) : (
                        <span className="gcard__icon">
                          <Icon name={g.icon} size={30} />
                        </span>
                      )}
                    </span>
                    <span className="gcard__body">
                      <b>{g.title}</b>
                      <span>{g.desc}</span>
                      <span className="card__go">
                        Read <Icon name="arrow" size={16} />
                      </span>
                    </span>
                  </a>
                </Reveal>
              ))}
            </ul>
          </section>
        ))}

        <div className="hints">
          <a href={LINKS.readme}>
            <Key>R</Key> ReadMe
          </a>
          <a href={LINKS.support}>
            <Key>S</Key> Support
          </a>
          <a href={one ? LINKS.guides : LINKS.home}>
            <Key>Esc</Key> {one ? 'All guides' : 'Back to home'}
          </a>
        </div>
      </main>
      <Footer />
    </>
  );
}

/**
 * `doc` is the guide id from the HTML file's data-doc attribute, `group` a group id from data-group;
 * with neither this is the hub. `game` is the page data of a kind: 'game' guide, loaded by guides.jsx.
 */
export default function Guides({ doc, group, game }) {
  const i = ALL_GUIDES.findIndex((g) => g.id === doc);
  if (i < 0) return <Hub only={group} />;
  const meta = ALL_GUIDES[i];
  const link = (g) => g && { label: g.title, href: href(g.id) };

  // No sidebar on guides: the other guides are in the nav's Guides menu, and "On this page" is a bar.
  const shared = {
    nav: 'Guides',
    topBar: true,
    kicker: <a href={groupHref(meta.group)}>{meta.groupTitle}</a>,
    crumb: { label: 'Guides', href: LINKS.guides },
    pager: { prev: link(ALL_GUIDES[i - 1]), next: link(ALL_GUIDES[i + 1]) },
    hints: [{ key: 'S', label: 'Support', href: LINKS.support }],
  };

  if (meta.kind === 'cards' && DATA[doc]?.atlas) return <AtlasDoc shared={shared} meta={meta} data={DATA[doc]} />;
  if (meta.kind === 'cards' && DATA[doc]?.journal) return <JournalDoc shared={shared} meta={meta} data={DATA[doc]} />;
  if (meta.kind === 'cards' && DATA[doc]?.timeline) return <TimelineDoc shared={shared} meta={meta} data={DATA[doc]} />;
  if (meta.kind === 'cards' || meta.kind === 'game') {
    return <BrowserDoc shared={shared} meta={meta} data={meta.kind === 'game' ? game : DATA[doc]} />;
  }
  return <Doc {...shared} source={SOURCE[doc]} folds open={meta.open} />;
}

/** A guide drawn as an atlas (New Lands): the gateway map, the lands as cards, and the chosen land. */
function AtlasDoc({ shared, meta, data }) {
  const [land, choose] = useAtlas(data);
  return <Doc {...shared} page={{ title: meta.title, intro: data.intro || meta.desc, toc: atlasToc(data, land), render: () => <Atlas data={data} land={land} choose={choose} /> }} />;
}

/** A guide drawn as a quest journal (Quest Expansions): the list of quests beside the chosen quest's page. */
function JournalDoc({ shared, meta, data }) {
  return <Doc {...shared} page={{ title: meta.title, intro: data.intro || meta.desc, toc: journalToc(data), render: () => <Journal data={data} /> }} />;
}

/** A guide drawn as questline timelines (Main Quests): the start cards choose the line on show. */
function TimelineDoc({ shared, meta, data }) {
  const [line, choose] = useTimeline(data);
  return (
    <Doc
      {...shared}
      page={{
        title: meta.title,
        intro: data.intro || meta.desc,
        toc: timelineToc(data, line),
        render: () => <Timeline data={data} line={line} choose={choose} />,
      }}
    />
  );
}

const LEAD_BLOCKS = { planner: Planner, bestiary: Bestiary };

/** Markdown in which a line `{{planner}}` or `{{bestiary}}` places that block (its data is the guide's key of that name). */
const withBlocks = (text, data) =>
  text.split(/^\{\{(\w+)\}\}$/m).map((part, i) => {
    if (i % 2 === 0) return <Md key={i}>{part}</Md>;
    const Block = LEAD_BLOCKS[part];
    return Block && data[part] ? <Block key={i} data={data[part]} /> : null;
  });

/**
 * A card browser guide. With `paths` in its data, the contents bar follows the chosen path; with `maps`, the map or the cards.
 * `lead` and `after` (markdown) are shown above and below the cards, and their headings join the contents bar (Starting a new game).
 * `levelup` puts the level-up screen above the lead, and `planner` the skill-point planner and `bestiary` the kill XP
 * tiers, each where markdown has a `{{planner}}` or `{{bestiary}}` line. A path may carry markdown of its own
 * (`lead`, `after`), shown around its sections while it's chosen (Skills & Levelling).
 */
function BrowserDoc({ shared, meta, data }) {
  const [path, choose] = usePath(data);
  const mv = useMapView(data, meta.noun);
  // A path with markdown of its own (Skills & Levelling): its headings join the contents bar while it's chosen.
  const current = data.paths?.find((p) => p.id === path);
  return (
    <Doc
      {...shared}
      page={{
        title: meta.title,
        intro: data.intro || meta.desc,
        // A roster (Followers) has its own groups and filters, and a codex (Expanded Followers) its own
        // page strip, so neither has a contents bar.
        toc: data.roster || data.codex
          ? []
          : [
              ...headings(data.lead || ''),
              ...(data.quiz ? [{ level: 2, text: data.quiz.title, id: slugify(data.quiz.title) }] : []),
              ...headings(current?.lead || ''),
              ...browserToc(data, path, mv),
              ...headings(current?.after || ''),
              ...headings(data.after || ''),
            ],
        render: (query) =>
          data.roster ? (
            <Roster data={data} />
          ) : data.codex ? (
            <Codex data={data} roster={DATA.followers} />
          ) : (
            <>
              {data.levelup && <LevelUp data={data.levelup} />}
              {data.lead && withBlocks(data.lead, data)}
              <Browser data={data} query={query} noun={meta.noun} path={path} choose={choose} mv={mv} renderMd={(text) => withBlocks(text, data)} />
              {data.after && <Md>{data.after}</Md>}
            </>
          ),
      }}
    />
  );
}
