import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Multi-page static site: every page is its own HTML entry.
// To add a page: create <name>/index.html + src/<name>.jsx and register it below.
export default defineConfig({
  // GitHub Pages serves a project site under /<repo>/; the deploy workflow sets BASE_PATH.
  // With a custom domain (lorerim.com) the base is simply '/'.
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  build: {
    // three.js (the hero's 3D mark) is one large chunk, loaded lazily after first paint
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        readme: resolve(import.meta.dirname, 'readme/index.html'),
      },
    },
  },
});
