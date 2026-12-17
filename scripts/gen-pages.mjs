// Writes every page's HTML entry file from the one template below: every page listed in
// scripts/pages.mjs (the home page, the ReadMe, the support and guides hubs, and every page in
// src/support/docs.js and src/guides/docs.js).
// Run it (npm run gen:pages) after adding or renaming a page, or after changing the template.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PAGES, ogPath } from './pages.mjs';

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
const page = ({ dir, title, share, desc, doc, group, entry = 'support', imports, image }) => `<!doctype html>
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
    <!-- Link previews. The paths are made absolute (https://...) by the share-urls plugin in vite.config.js. -->
    <link rel="canonical" href="/${dir ? `${dir}/` : ''}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="LoreRim" />
    <meta property="og:locale" content="en_GB" />
    <meta property="og:url" content="/${dir ? `${dir}/` : ''}" />
    <meta property="og:title" content="${esc(share)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:image" content="/${ogPath(dir)}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(dir ? `LoreRim: ${share}` : share)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(share)}" />
    <meta name="twitter:description" content="${esc(desc)}" />
    <meta name="twitter:image" content="/${ogPath(dir)}" />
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

function write(dir, html) {
  mkdirSync(resolve(root, dir), { recursive: true });
  writeFileSync(resolve(root, dir, 'index.html'), html);
  console.log(dir ? `${dir}/index.html` : 'index.html');
}

PAGES.forEach((p) => write(p.dir, page(p)));

// Remove generated pages that no longer match an entry (a guide renamed, moved or deleted), so the
// build does not keep publishing them. Only folders holding nothing but an index.html are removed.
const keep = new Set(PAGES.map((p) => p.dir));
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
