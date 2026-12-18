# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The website for LoreRim, a Skyrim AE Wabbajack modlist. It replaced the old Google Sites page at lorerim.com (still up at v4.lorerim.com). `README.md` is written for the modlist author, who is not a developer: it covers editing content, adding pages, deploying, the page/entry table and the brand tokens. Read it first, and keep it accurate when you change how content is authored.

## Commands

```bash
npm run dev        # Vite dev server, http://localhost:5173
npm run build      # production build into dist/ — the only automated check (no tests, no linter)
npm run preview    # serve dist/
npm run gen:pages  # regenerate every page's index.html from scripts/pages.mjs (which reads the docs.js lists)
npm run gen:og     # render every page's link preview picture into public/img/og/ (headless Chrome)
npm run check:content  # broken links/anchors, duplicate headings, missing images, docs.js out of step
npm run check:site     # every page in headless Chrome at 390px + 1440px (needs a build; see options below)
npm run import:lorerim -- --install "<LoreRim install>"  # rewrite content/game/ from the list's plugins (--dry-run to preview)
npm run test:import    # the importer's tests (node --test over tools/import)
```

The site has no unit test suite (only the importer does, `test:import`). Verify changes with the **check-site** skill (`.claude/skills/check-site/`). It runs the three checks above in order. `check:site` takes `-- --pages /,/read-me/`, `-- --only mobile|desktop`, `-- --shots` (screenshots to `.check/`) and `-- --url <server>` (dev server or the live site). It reports errors, failed requests, horizontal overflow and the hero logo flight. Look at screenshots for visual changes. To add, rename or remove a guide or support page, use the **add-guide** skill. To render or fix armor pictures, use the **render-armor** skill; to render a follower posed with their weapon (from the game's own animations), the **render-follower** skill (and the **render-reviewer** agent in `.claude/agents/` to check a batch of either). To find out what the installed list contains (records by name or keyword, unique armor, which mod a file comes from, what the Expanded Followers say), use the **query-lorerim** skill and `tools/query/`; the install is at `C:\modding\modlists\LoreRim`.

Deploys: `.github/workflows/deploy.yml` runs on every push to `main` (repo `themoddingbungalo/lorerim-site`, live at https://lorerim.com/; www and the github.io address redirect there, and the old Google Site stays at v4.lorerim.com). It runs `check:content`, then builds with `BASE_PATH` set to the Pages base path and `SITE_URL` to its full address (for the link preview tags).

## Architecture

**Multi-page static site with no router.** Every URL is its own HTML entry, registered in `vite.config.js`. `support/` and `guides/` are picked up automatically: the hub `index.html` plus every subfolder that has an `index.html`. Every page's HTML file, the home page and the ReadMe included, is **generated** by `scripts/gen-pages.mjs` from one template and the page list in `scripts/pages.mjs` (the support and guide pages from `src/support/docs.js` and `src/guides/docs.js`); don't hand-edit them. Each one carries `data-doc="<id>"` on `#root`, which the page component uses to pick the hub or a single page. Support pages share the entry `src/support.jsx`. A guide page has a short inline script, written by `gen-pages.mjs`, that imports only that guide's own content file and hands it to `mount()` in `src/guides.jsx`, so a guide page never downloads the other guides (a guide that reads another guide's file names it with `uses` in `docs.js`, as Expanded Followers does). Vite bundles those inline scripts into ordinary files.

**Content is data, not code.**
- Markdown lives in `content/` and is pulled in at build time with `import.meta.glob(..., { query: '?raw', eager: true })`.
- `Support.jsx` globs the support pages, and `src/lib/searchData.js` globs everything (it is loaded on demand, the first time the search box is used). The nav search index is built from the same sources as the pages, so a new content type must be added there too.
- Dolls, Armor and Player Homes are JSON card browsers (`kind: 'cards'`), rendered by `components/Browser.jsx`. A Player Homes card's `photos` row is a `Gallery.jsx` (first picture large). Armor's `figure` rows are renders of each set as worn, made by `tools/armor-renders/` (`npm run render:armor`: Blender + PyNifly from the list's winning meshes and textures; see its README). Its `sets.json` names map to the guide's card names. The Dolls cards' `figure` rows come from the same tool (`--sets tools/armor-renders/dolls.json --out dolls`), and so do the Food cards' (`foods.json`, written by `food-list.mjs`; `game.js` adds a picture row to every dish).
- Races, Deities (id `blessings`), Birthsigns, Traits, Perks, Destiny, Supernatural and Food are `kind: 'game'`: the same card browser, fed by `content/game/`. That folder is **generated** by `tools/import/` (the GigaPlanner Plus importer, MIT) from a local LoreRim install; don't hand-edit it, and don't delete it before an import (perk tree positions and some wording are carried over from the existing files). See `tools/import/README.md`.
  - `src/guides/game.js` turns the game files into browser data (one adapter per guide). It is plain JS so the nav search and `check-content.mjs` use it too.
  - Each game guide has its own entry, `src/game/<id>.jsx`, which statically imports just the files that guide reads and calls `mount()` from `guides.jsx`. Static imports on purpose: an `await` in a `blocking="render"` entry lets the browser paint an empty page. If an adapter starts reading another file, add it to `gameFiles()` and to the entry's import list (`check:content` compares the two).
  - `components/PerkTree.jsx` draws a perk tree from the node positions in the data. Tree sections have no cards: a perk is read in the tree's pinned detail bar, and `#perk-id` in the address selects it (nav search results and "Requires" links rely on this).
  - Deities are grouped by `DEITY_GROUPS` in `game.js` (the game data has no pantheons); `check:content` warns about a deity in no group.
  - Traits are grouped by playstyle by `TRAIT_GROUPS` in `game.js`, and `check:content` warns about a trait in no group. Each trait's text is split into benefits and costs by wording rules in `traitRules()`; when a new trait is sorted wrongly, add a phrase to `GAIN` or `TURN` there.
  - Food (`content/game/food.json`) comes from the importer's `food` domain (`tools/import/lib/food.mjs`), which has its own fast reader (`lib/raw-records.mjs`) over the whole load order. The file holds facts only; the Food page's sections are decided by `foodSection()` in `game.js`.
- Home page copy is in `src/content/home.js`. Links and nav items are in `src/config.js`.

**One doc layout, one Markdown renderer.** The readme, support pages and guides all render through `pages/Doc.jsx` and `components/Md.jsx`. The readme and support pages have a sticky sidebar (sibling pages + "On this page"), which on ≤900px becomes a horizontal pinned bar. Guides pass `topBar`: no sidebar, full content width, and "On this page" is that pinned bar (`.tocbar`) at every size; the other guides are reached through the nav's Guides dropdown (`components/NavMenu.jsx`, listed from `src/guides/docs.js`; `menu: 'guides'` on the entry in `config.js` NAV). Md.jsx gives Markdown site-specific meaning:
- numbered lists become step panels;
- blockquotes become callouts (a bold first line means a warning);
- a bare YouTube URL becomes a click-to-load embed;
- a line of two or more pictures becomes a gallery (`components/Gallery.jsx`): `-sm.webp` thumbnails, lazy-loaded, and a `<dialog>` full-screen view that loads the large picture on demand;
- `####` headings become fold-out entries (or open cards with `open: true`);
- paths starting with `/` are rewritten through `url()`.

Heading ids come from `src/lib/slug.js`. Anchors and search links depend on it, so changing it breaks existing links.

**Base path.** The site may be served under `/<repo>/`. Every internal link and asset path must go through `url()` from `src/config.js` (or `import.meta.env.BASE_URL`). Never hard-code `/path`.

**Content-Security-Policy.** The `content-security-policy` plugin in `vite.config.js` adds a CSP `<meta>` to every built page (build only, not the dev server): scripts, fonts and requests from the site itself, inline scripts by hash, pictures from the site and `i.ytimg.com`, frames from `youtube-nocookie.com`. Anything loaded from a new outside host must be added there; `check:site` shows what the policy blocks as console errors. The two redirect pages in `public/` are not built, so they carry no policy.

**Page transitions.**
- Each HTML file has an inline `<style>` that paints the dark background and sets up the cross-document view transition: the nav keeps `view-transition-name: nav` and only the content fades.
- `src/lib/transition.js` is the fallback for browsers without that.
- Entries render through `render()` in `src/lib/render.jsx` (which also loads the font, `transition.js` and `base.css`): `flushSync` behind `blocking="render"` (a Vite plugin in `vite.config.js` re-adds the attribute), so a page never paints without its nav.
- The inline head lives in the template in `gen-pages.mjs`: change it there and rerun `gen:pages`. It preloads the picture behind the page header (`image`), and the `preload-font` plugin in `vite.config.js` adds a preload for the Latin Jost file to every built page. The two redirect pages in `public/` (`home/`, `guides/character/divine/`) have a short head of their own.

**Link previews.** Every page has Open Graph and Twitter tags (`og:title` is the page's bare name from `share` in `pages.mjs`; `og:site_name` carries "LoreRim") and a 1200×630 JPEG in `public/img/og/<dir with - for />.jpg`, rendered by `scripts/gen-og.mjs` (puppeteer-core, Chrome or `CHROME_PATH`) from each page's `bg`, `kicker`, `share` and `desc`. The pictures are committed, not built in CI. The template writes `og:url`, `og:image`, `twitter:image` and the canonical link as `/path`; the `share-urls` plugin in `vite.config.js` makes them absolute from `SITE_URL` (set by the deploy workflow from `configure-pages`' `base_url`; default `https://lorerim.com/`). `check:content` warns about a page with no picture.

**Motion.**
- `src/lib/scroll.js` is the single shared scroll listener (`onScroll(fn(y, vh))`, `clamp01`, `reducedMotion`). Use it instead of adding new listeners. It also holds the small browser helpers the components share: `scrollBehavior()` (for scripted scrolls), `narrow()` (the 900px breakpoint), `hashId()` (the `#id` in the address) and `onHash(fn)` (follow it; `useEffect(() => onHash(follow), [...])`). Use these rather than new `matchMedia` or `hashchange` code.
- `components/Reveal.jsx` holds the scroll reveals.
- All motion must respect `prefers-reduced-motion`.

**Home hero ↔ nav logo coupling (desktop, >820px).**
- On the home page the nav wordmark is hidden at the top. On scroll, `Hero.jsx` translates and scales the hero `<h1>` wordmark onto the nav wordmark's measured rect over `LOGO_RUN × viewport height`, then sets `html.logo-docked`.
- `Home.jsx` passes the same `LOGO_RUN` to `<Nav solidAt>`, so the bar turns solid exactly when the logo docks.
- The CSS that hides and shows the two logos is in `base.css` (`html:has(.hero):not(.logo-docked)`) and `home.css`.
- If you change nav or wordmark sizing, recheck that the flight still lands exactly on the nav logo.
- On mobile the nav shows the LR emblem instead, and the hero title just fades.

**Logo geometry is code.**
- `components/emblemShape.js` holds the diamond emblem's stroke list. It is shared by the flat SVG (`Emblem.jsx`) and the lazily loaded three.js hero scene (`heroScene.js`), so there is no model file.
- `components/lrShape.js` holds the "LR" glyph outlines, generated by tracing `public/img/wordmark.webp`. Treat it as generated data.
- `BungaloLogo.jsx` / `bungaloScene.js` are the same pattern for the Bungalo section.
- three.js loads after first paint; without WebGL the SVG stays.

## Styling

Plain CSS in `src/styles/`. The look is Norden UI (the list's in-game UI): flat panels, 1px hairlines, a muted monochrome palette, the Jost font, and gold (`--gold`) as the only warm accent. The tokens are in `base.css` and the README.

Layout gotchas already hit here:
- Content width is `--wrap` (1240px) with `--gutter` padding. The nav's padding aligns it to the same column.
- `backdrop-filter` on `.nav` creates a containing block for `position: fixed` children. The mobile menu and the mobile search turn the blur off while open for that reason.
- Use `minmax(0, 1fr)` grid columns wherever a child scrolls horizontally. Keep side-entering reveals vertical on mobile. Both prevent horizontal page overflow on phones.
