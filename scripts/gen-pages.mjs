// Writes the HTML entry file for the support hub and for every support page listed in
// src/support/docs.js. Run it (npm run gen:pages) after adding or renaming a support page.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUPPORT } from '../src/support/docs.js';

const root = resolve(import.meta.dirname, '..');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const page = ({ title, desc, doc }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#131315" />
    <meta name="color-scheme" content="dark" />
    <!-- Inline so the dark ground and the fade-in apply before the stylesheet loads (no white flash) -->
    <style>
      html { background: #131315; color-scheme: dark; }
      #root { animation: page-in 0.7s cubic-bezier(0.2, 0.7, 0.1, 1) both; transition: opacity 0.26s ease; }
      html.is-leaving #root { opacity: 0; }
      @keyframes page-in { from { opacity: 0; } }
      @media (prefers-reduced-motion: reduce) { #root { animation: none; } }
    </style>
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  </head>
  <body>
    <div id="root"${doc ? ` data-doc="${doc}"` : ''}></div>
    <script type="module" src="/src/support.jsx"></script>
  </body>
</html>
`;

function write(dir, html) {
  mkdirSync(resolve(root, dir), { recursive: true });
  writeFileSync(resolve(root, dir, 'index.html'), html);
  console.log(`${dir}/index.html`);
}

write(
  'support',
  page({
    title: 'Support — LoreRim',
    desc: 'FAQs, known issues, performance tips and other help for the LoreRim modlist.',
  })
);
SUPPORT.forEach((d) => write(`support/${d.id}`, page({ title: `${d.title} — LoreRim Support`, desc: d.desc, doc: d.id })));
