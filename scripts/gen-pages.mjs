// Writes every page's HTML entry file from the one template below: the home page, the ReadMe, the
// support and guides hubs, and every page listed in src/support/docs.js and src/guides/docs.js.
// Run it (npm run gen:pages) after adding or renaming a page, or after changing the template.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ALL_GUIDES, GUIDES, groupPath } from '../src/guides/docs.js';
import { SUPPORT } from '../src/support/docs.js';

const root = resolve(import.meta.dirname, '..');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * One page's HTML.
 *   entry    its script, a file under src/ ('support' is src/support.jsx)
 *   imports  instead of entry, for a guide: what the page shows, as { name: file }; the page's script
 *            imports just those files and hands them to mount() in src/guides.jsx. Static imports on
 *            purpose: they download with the page, so it renders in one go and loads no other guide.
 *   image    the picture behind the page's header, fetched early (it is set from the script otherwise)
 */
const page = ({ title, desc, doc, group, entry = 'support', imports, image }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#131315" />
    <meta name="color-scheme" content="dark" />
    <!-- Inline so it applies before the stylesheet loads: the dark ground (no white flash) and the
         page-to-page transition, where the nav stays put and only the content fades. -->
    <style>
      html { background: #131315; color-scheme: dark; }
      @view-transition { navigation: auto; }
      .nav { view-transition-name: nav; }
      ::view-transition-old(root) { animation: page-out 0.22s ease both; }
      ::view-transition-new(root) { animation: page-in 0.5s cubic-bezier(0.2, 0.7, 0.1, 1) 0.2s both; }
      ::view-transition-group(nav) { animation-duration: 0.3s; }
      /* Browsers without cross-page view transitions: src/lib/transition.js fades the content instead */
      html.no-vt #root > :not(.nav) { animation: page-in 0.5s cubic-bezier(0.2, 0.7, 0.1, 1) backwards; transition: opacity 0.22s ease; }
      html.no-vt.is-leaving #root > :not(.nav) { opacity: 0; }
      @keyframes page-in { from { opacity: 0; } }
      @keyframes page-out { to { opacity: 0; } }
      @media (prefers-reduced-motion: reduce) {
        @view-transition { navigation: none; }
        html.no-vt #root > :not(.nav) { animation: none; }
      }
    </style>
    <script>
      if (!window.CSSViewTransitionRule) document.documentElement.classList.add('no-vt');
    </script>
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />${image ? `
    <link rel="preload" as="image" href="/${image}" fetchpriority="high" />` : ''}
    ${imports ? guideScript(imports) : `<script type="module" blocking="render" src="/src/${entry}.jsx"></script>`}
  </head>
  <body>
    <div id="root"${doc ? ` data-doc="${doc}"` : ''}${group ? ` data-group="${group}"` : ''}></div>
  </body>
</html>
`;

const guideScript = (imports) => `<script type="module" blocking="render">
      import { mount } from '/src/guides.jsx';${Object.entries(imports)
        .map(([name, file]) => `\n      import ${name} from '/${file}';`)
        .join('')}
      mount({ ${Object.keys(imports).join(', ')} });
    </script>`.replace('mount({  })', 'mount()');

/** What a guide's page imports: its own file, and the other guides' files it names in docs.js (`uses`). */
const guideImports = (d) =>
  d.kind === 'cards'
    ? { data: `content/guides/${d.id}.json`, ...Object.fromEntries(Object.entries(d.uses ?? {}).map(([name, id]) => [name, `content/guides/${id}.json`])) }
    : { source: `content/guides/${d.id}.md?raw` };

function write(dir, html) {
  mkdirSync(resolve(root, dir), { recursive: true });
  writeFileSync(resolve(root, dir, 'index.html'), html);
  console.log(dir ? `${dir}/index.html` : 'index.html');
}

write(
  '',
  page({
    title: 'LoreRim — Skyrim, overhauled',
    desc: 'LoreRim is a complete overhaul of Skyrim Anniversary Edition: Requiem roleplaying, modern combat and a rebuilt world, installed automatically through Wabbajack.',
    entry: 'main',
    image: 'img/hero.webp',
  })
);
write(
  'read-me',
  page({
    title: 'ReadMe — LoreRim',
    desc: 'System requirements, installation, post-installation and updating instructions for the LoreRim Wabbajack modlist.',
    entry: 'readme',
    image: 'img/readme.webp',
  })
);

write(
  'support',
  page({
    title: 'Support — LoreRim',
    desc: 'FAQs, known issues, performance tips and other help for the LoreRim modlist.',
    image: 'img/support.webp',
  })
);
SUPPORT.forEach((d) => write(`support/${d.id}`, page({ title: `${d.title} — LoreRim Support`, desc: d.desc, doc: d.id, image: 'img/support.webp' })));

write(
  'guides',
  page({
    title: 'Guides — LoreRim',
    desc: 'Guides to character building, the world and the quests of the LoreRim modlist.',
    imports: {},
  })
);
GUIDES.forEach((g) =>
  write(groupPath(g.id).slice(0, -1), page({ title: `${g.title} — LoreRim Guides`, desc: g.desc, group: g.id, imports: {} }))
);
ALL_GUIDES.forEach((d) =>
  // A guide fed by the imported game data has its own entry script, which imports the data it shows.
  write(
    d.path.slice(0, -1),
    page({ title: `${d.title} — LoreRim Guides`, desc: d.desc, doc: d.id, ...(d.kind === 'game' ? { entry: `game/${d.id}` } : { imports: guideImports(d) }) })
  )
);

// Remove generated pages that no longer match an entry (a guide renamed, moved or deleted), so the
// build does not keep publishing them. Only folders holding nothing but an index.html are removed.
const keep = new Set([
  'support',
  ...SUPPORT.map((d) => `support/${d.id}`),
  'guides',
  ...GUIDES.map((g) => groupPath(g.id).slice(0, -1)),
  ...ALL_GUIDES.map((d) => d.path.slice(0, -1)),
]);
function prune(dir) {
  for (const d of readdirSync(resolve(root, dir), { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const sub = `${dir}/${d.name}`;
    prune(sub);
    const left = readdirSync(resolve(root, sub));
    if (!keep.has(sub) && left.every((f) => f === 'index.html')) {
      rmSync(resolve(root, sub), { recursive: true });
      console.log(`removed ${sub}/`);
    }
  }
}
prune('support');
prune('guides');
