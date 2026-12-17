import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves a project site under /<repo>/; the deploy workflow sets BASE_PATH.
// With a custom domain (lorerim.com) the base is simply '/'.
const base = process.env.BASE_PATH || '/';
// The site's full address, base path included. Link previews (Discord, Reddit, ...) need absolute
// URLs; the deploy workflow sets SITE_URL to the address GitHub Pages serves the site at.
const site = (process.env.SITE_URL || 'https://lorerim.com/').replace(/\/?$/, '/');

// Multi-page static site: every page is its own HTML entry.
// To add a page: add it to scripts/gen-pages.mjs (which writes its index.html), create src/<name>.jsx and register it below.
// support/ and guides/: every index.html in the folder tree, e.g. guides/character/race/ (written by `npm run gen:pages`).
const section = (name) => {
  const entries = {};
  const walk = (rel) => {
    const dir = resolve(import.meta.dirname, rel);
    if (existsSync(resolve(dir, 'index.html'))) entries[rel.replaceAll('/', '-')] = resolve(dir, 'index.html');
    for (const d of readdirSync(dir, { withFileTypes: true })) if (d.isDirectory()) walk(`${rel}/${d.name}`);
  };
  walk(name);
  return entries;
};

// Vite rewrites each page's <script> tags and drops their blocking="render"; put it back.
const renderBlocking = {
  name: 'render-blocking-entry',
  enforce: 'post',
  transformIndexHtml: (html) =>
    html.replaceAll('<script type="module" crossorigin', '<script type="module" blocking="render" crossorigin'),
};

// Fetch the text font (Jost, the Latin file) alongside the stylesheet instead of after it, so the
// page's first paint is already in the right font. The other alphabets' files load only if used.
const preloadFont = {
  name: 'preload-font',
  apply: 'build',
  transformIndexHtml(html, { bundle }) {
    const font = Object.keys(bundle ?? {}).find((name) => /jost-latin-wght-normal[^/]*\.woff2$/.test(name));
    if (!font) return html;
    return [{ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `${base}${font}`, crossorigin: true }, injectTo: 'head' }];
  },
};

// Link previews: the page's address, its canonical link and its preview picture (written by
// gen-pages.mjs as '/path') become full https:// addresses, which is what Discord, Reddit, X and
// Facebook require. Runs first, so Vite leaves the now-external URLs alone. Build only.
const shareUrls = {
  name: 'share-urls',
  apply: 'build',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace(
        /(<(?:meta (?:property="og:(?:url|image)"|name="twitter:image") content|link rel="canonical" href)=")\/([^"]*)"/g,
        (_, head, path) => `${head}${site}${path}"`
      ),
  },
};

// A Content-Security-Policy on every built page (GitHub Pages cannot send it as a header, so it is
// a <meta>). Scripts run only from this site, plus the inline ones written in the page itself, which
// are allowed by their hash. If a page starts loading something from another site (a new video host,
// an outside image), add that host here; `npm run check:site` reports anything the policy blocks.
// Build only: the dev server injects its own inline scripts.
const contentSecurityPolicy = {
  name: 'content-security-policy',
  apply: 'build',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const hashes = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
        (m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`
      );
      const policy = [
        "default-src 'self'",
        `script-src 'self' ${hashes.join(' ')}`.trim(),
        // React sets inline style attributes
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https://i.ytimg.com",
        "font-src 'self'",
        "connect-src 'self'",
        'frame-src https://www.youtube-nocookie.com',
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ');
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
    },
  },
};

export default defineConfig({
  base,
  plugins: [react(), shareUrls, renderBlocking, preloadFont, contentSecurityPolicy],
  build: {
    // three.js (the hero's 3D mark) is one large chunk, loaded lazily after first paint
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        readme: resolve(import.meta.dirname, 'read-me/index.html'),
        ...section('support'),
        ...section('guides'),
      },
    },
  },
});
