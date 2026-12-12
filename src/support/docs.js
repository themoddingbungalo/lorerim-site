// The support pages, in the order they are listed. Plain JS so both the site and
// scripts/gen-pages.mjs (which writes each page's HTML file) can read it.
//
// To add a page: write content/support/<id>.md, add it here, then run `npm run gen:pages`.
//   search: true  adds a filter box over the page's fold-out entries (#### headings).
export const SUPPORT = [
  {
    id: 'faqs',
    title: 'FAQs',
    desc: 'Quick answers to the questions asked most often. Check here before posting on Discord.',
    icon: 'help',
    search: true,
  },
  {
    id: 'controller-support',
    title: 'Controller Support',
    desc: 'Setting up a controller with Complete Controller Setup and picking a layout.',
    icon: 'gamepad',
  },
  {
    id: 'stability-performance',
    title: 'Stability & Performance',
    desc: 'How to keep the list stable and squeeze more frames out of it.',
    icon: 'gauge',
  },
  {
    id: 'known-issues',
    title: 'Known Issues',
    desc: 'Bugs we already know about and their fixes, plus missing Creation Club downloads.',
    icon: 'alert',
    search: true,
  },
  {
    id: 'safe-to-modify',
    title: 'Safe to Modify',
    desc: 'The optional mods and MCM settings you can change without breaking Rule 11.',
    icon: 'sliders',
  },
  {
    id: 'safe-saving',
    title: 'Safe Saving',
    desc: 'Saving, loading and respawning without corrupting your save.',
    icon: 'save',
  },
];
