// Site-wide links and settings. Edit here; every page reads from this file.

const base = import.meta.env.BASE_URL;

/** Build a URL to a file in /public or to another page of this site. */
export const url = (path = '') => `${base}${path.replace(/^\//, '')}`;

// Pages of the old site that have not been rebuilt here yet point at the live site.
// Swap each one for url('<page>/') as it gets rebuilt.
const LIVE = 'https://www.lorerim.com';

export const LINKS = {
  home: url(''),
  readme: url('readme/'),
  support: url('support/'),
  faq: url('support/faqs/'),
  guides: `${LIVE}/guides/character`,
  planner: 'https://watchis.github.io/Lorerim-GigaPlannerPlus/',
  wabbajack: 'https://www.wabbajack.org/',
  discord: 'https://discord.gg/bungalo',
};

export const NAV = [
  { label: 'ReadMe', href: LINKS.readme },
  { label: 'Guides', href: LINKS.guides, external: true },
  { label: 'Support', href: LINKS.support },
  { label: 'GigaPlanner', href: LINKS.planner, external: true },
];

export const CREATOR_LINKS = [
  { label: 'Discord', icon: 'chat', href: 'https://discord.gg/Tb5ETzBYjd' },
  { label: 'Ko-fi', icon: 'cup', href: 'https://ko-fi.com/biggieboss' },
  { label: 'YouTube', icon: 'play', href: 'https://www.youtube.com/channel/UCStyV65Kru6pNQ4YhVDvoYQ' },
];
