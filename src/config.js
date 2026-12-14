// Site-wide links and settings. Edit here; every page reads from this file.

const base = import.meta.env.BASE_URL;

/** Build a URL to a file in /public or to another page of this site. */
export const url = (path = '') => `${base}${path.replace(/^\//, '')}`;

export const LINKS = {
  home: url(''),
  readme: url('read-me/'),
  support: url('support/'),
  faq: url('support/faqs/'),
  guides: url('guides/'),
  wabbajack: 'https://www.wabbajack.org/',
  discord: 'https://discord.gg/bungalo',
  bungalo: 'https://themoddingbungalo.com',
};

export const NAV = [
  { label: 'ReadMe', href: LINKS.readme },
  { label: 'Support', href: LINKS.support },
  // menu: the nav shows a dropdown of every guide (src/guides/docs.js) instead of a plain link.
  { label: 'Guides', href: LINKS.guides, menu: 'guides' },
];

export const CREATOR_LINKS = [
  { label: 'Nexus', icon: 'nexus', href: 'https://www.nexusmods.com/profile/biggieboss' },
  { label: 'Ko-fi', icon: 'cup', href: 'https://ko-fi.com/biggieboss' },
  { label: 'YouTube', icon: 'play', href: 'https://www.youtube.com/channel/UCStyV65Kru6pNQ4YhVDvoYQ' },
];
