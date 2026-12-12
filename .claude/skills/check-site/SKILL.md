---
name: check-site
description: Check the LoreRim site after a change. Runs the content checker and the build, then opens every page in headless Chrome at phone (390px) and desktop (1440px) widths, reporting JS/console errors, failed requests, horizontal overflow and the hero-to-nav logo flight. Use after any change to src/, content/ or public/, before committing, or when asked to check, test or verify the site (locally or the live GitHub Pages site).
---

# Check the site

Run these from the repo root, in order. Stop at the first step that fails and fix it before going on.

1. **Content**: `npm run check:content`
   - It checks for duplicate heading links, broken `#anchors` and page links, missing images, and support/guide pages that are out of step with `docs.js` or their generated HTML.
   - Errors fail it; warnings don't.
   - Each line names `file:line` and what to change.
2. **Build**: `npm run build`
3. **Browser**: `npm run check:site`
   - It serves `dist/` with `vite preview` on port 4317, checks every page at both widths, then stops the server itself.
   - It takes about two minutes for the whole site.
   - Options go after `--`:
     - `-- --pages /,/read-me/` checks only those pages, which is much faster while iterating.
     - `-- --only mobile` or `-- --only desktop` checks one width.
     - `-- --url http://localhost:5173` checks an already-running dev server instead (no build needed).
     - `-- --url https://themoddingbungalo.github.io/lorerim-site` checks the live site.
     - `-- --shots` saves a screenshot per screen-height to `.check/` (gitignored) as `<width>-<page>-NN.png`.
   - In Git Bash, prefix the command with `MSYS_NO_PATHCONV=1` when you pass `--pages /`. Otherwise `/` is rewritten to a Windows path.

The checks find breakage, not ugliness. For a visual change, run with `--shots` limited to the affected pages, then look at the PNGs with the Read tool, at both widths, before calling it done.

## Reading the results

- `page is Npx wide on a 390px screen; sticking out: ...` means horizontal overflow on phones. The usual causes:
  - a grid column missing `minmax(0, 1fr)` around something that scrolls sideways;
  - a `reveal--left/right` that slides in sideways on mobile;
  - a fixed width.

  Elements inside a clipping ancestor are left out of the list on purpose.
- `logo flight: ...` (desktop, home page only) means the hero wordmark no longer lands on the nav logo, or both logos show at once. The pieces are `LOGO_RUN` and `measure()` in `src/components/Hero.jsx`, `solidAt` in `Home.jsx`, and the `.logo-docked` / `:has(.hero)` rules in `base.css` and `home.css`.
- `HTTP 404: .../img/...` usually means an asset path was hard-coded instead of going through `url()` from `src/config.js`.
- If Chrome can't be found, set `CHROME_PATH` to the Chrome executable.

Report the outcome plainly: which checks ran, and the problems found, if any. If you skipped a step, say so.
