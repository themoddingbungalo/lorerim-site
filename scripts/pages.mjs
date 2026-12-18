// Every page of the site, as one list: scripts/gen-pages.mjs writes each one's HTML file from it, and
// scripts/gen-og.mjs renders each one's link preview picture (public/img/og/<name>.jpg) from it.
//   dir      the page's folder ('' for the home page)
//   title    the browser tab's title
//   share    the title shown on a link preview (Discord, Reddit, ...): just the page's own name
//   kicker   the small gold line above it on the preview picture
//   desc     the description, in the page and on the preview
//   bg       the picture behind the preview's text
//   image    the picture behind the page's header, preloaded (only pages that have one)
//   doc, group, entry, imports   what the page shows (see gen-pages.mjs)
import { ALL_GUIDES, GUIDES, groupPath } from '../src/guides/docs.js';
import { SUPPORT } from '../src/support/docs.js';

/** Where a group page's preview picture comes from (the home page's section pictures). */
const GROUP_BG = { character: 'img/arcane.webp', world: 'img/world.webp', quests: 'img/quests.webp' };

/** A page's preview picture, from its folder: 'guides/character/race' → img/og/guides-character-race.jpg. */
export const ogName = (dir) => (dir ? dir.replaceAll('/', '-') : 'home');
export const ogPath = (dir) => `img/og/${ogName(dir)}.jpg`;

/** What a guide's page imports: its own file, and the other guides' files it names in docs.js (`uses`). */
const guideImports = (d) =>
  d.kind === 'cards'
    ? { data: `content/guides/${d.id}.json`, ...Object.fromEntries(Object.entries(d.uses ?? {}).map(([name, id]) => [name, `content/guides/${id}.json`])) }
    : { source: `content/guides/${d.id}.md?raw` };

export const PAGES = [
  {
    dir: '',
    title: 'LoreRim — Skyrim, overhauled',
    share: 'LoreRim — Skyrim, overhauled',
    kicker: 'Skyrim AE · Wabbajack modlist',
    desc: 'LoreRim is a complete overhaul of Skyrim Anniversary Edition: Requiem roleplaying, modern combat and a rebuilt world, installed automatically through Wabbajack.',
    entry: 'main',
    image: 'img/hero.webp',
    bg: 'img/hero.webp',
  },
  {
    dir: 'read-me',
    title: 'ReadMe — LoreRim',
    share: 'ReadMe',
    kicker: 'Install guide',
    desc: 'System requirements, installation, post-installation and updating instructions for the LoreRim Wabbajack modlist.',
    entry: 'readme',
    image: 'img/readme.webp',
    bg: 'img/readme.webp',
  },
  {
    dir: 'support',
    title: 'Support — LoreRim',
    share: 'Support',
    kicker: 'Help',
    desc: 'FAQs, known issues, performance tips and other help for the LoreRim modlist.',
    image: 'img/support.webp',
    bg: 'img/support.webp',
  },
  ...SUPPORT.map((d) => ({
    dir: `support/${d.id}`,
    title: `${d.title} — LoreRim Support`,
    share: d.title,
    kicker: 'Support',
    desc: d.desc,
    doc: d.id,
    image: 'img/support.webp',
    bg: 'img/support.webp',
  })),
  {
    dir: 'guides',
    title: 'Guides — LoreRim',
    share: 'Guides',
    kicker: 'Character · World · Quests',
    desc: 'Guides to character building, the world and the quests of the LoreRim modlist.',
    imports: {},
    bg: 'img/combat.webp',
  },
  ...GUIDES.map((g) => ({
    dir: groupPath(g.id).slice(0, -1),
    title: `${g.title} — LoreRim Guides`,
    share: g.title,
    kicker: 'Guides',
    desc: g.desc,
    group: g.id,
    imports: {},
    bg: GROUP_BG[g.id] ?? 'img/hero.webp',
  })),
  // A guide fed by the imported game data has its own entry script, which imports the data it shows.
  ...ALL_GUIDES.map((d) => ({
    dir: d.path.slice(0, -1),
    title: `${d.title} — LoreRim Guides`,
    share: d.title,
    kicker: `${d.groupTitle} guide`,
    desc: d.desc,
    doc: d.id,
    ...(d.kind === 'game' ? { entry: `game/${d.id}` } : { imports: guideImports(d) }),
    bg: d.og ?? (d.image ? `img/guides/card-${d.id}.webp` : GROUP_BG[d.group] ?? 'img/hero.webp'),
  })),
];
