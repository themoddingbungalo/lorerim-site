import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Multi-page static site: every page is its own HTML entry.
// To add a page: create <name>/index.html + src/<name>.jsx and register it below.
// Every folder under support/ with an index.html is a page (written by `npm run gen:pages`).
const SUPPORT = resolve(import.meta.dirname, 'support');
const supportPages = Object.fromEntries(
  readdirSync(SUPPORT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(resolve(SUPPORT, d.name, 'index.html')))
    .map((d) => [`support-${d.name}`, resolve(SUPPORT, d.name, 'index.html')])
);

// Vite rewrites each page's <script> tags and drops their blocking="render"; put it back.
const renderBlocking = {
  name: 'render-blocking-entry',
  enforce: 'post',
  transformIndexHtml: (html) =>
    html.replaceAll('<script type="module" crossorigin', '<script type="module" blocking="render" crossorigin'),
};

export default defineConfig({
  // GitHub Pages serves a project site under /<repo>/; the deploy workflow sets BASE_PATH.
  // With a custom domain (lorerim.com) the base is simply '/'.
  base: process.env.BASE_PATH || '/',
  plugins: [react(), renderBlocking],
  build: {
    // three.js (the hero's 3D mark) is one large chunk, loaded lazily after first paint
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        readme: resolve(import.meta.dirname, 'readme/index.html'),
        support: resolve(SUPPORT, 'index.html'),
        ...supportPages,
      },
    },
  },
});
