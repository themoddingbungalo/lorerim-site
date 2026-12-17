---
name: add-guide
description: Add a new guide or support page to the LoreRim site (or rename/remove one). Writes the content file, registers it in docs.js, converts its pictures to WebP, regenerates the page HTML and checks it shows up and is searchable. Use when asked to add, create, move, rename or remove a guide or support page.
---

# Add a guide or support page

A **guide** lives in `content/guides/<id>.md` and is registered in `src/guides/docs.js`, in one of the groups: `character`, `world` or `quests`. A **support page** lives in `content/support/<id>.md` and is registered in `src/support/docs.js`.

`<id>` is lowercase with dashes and names the content file and the card picture. The page's address is `/guides/<group>/<slug>/` (support: `/support/<id>/`), where `slug` defaults to the id. The scheme matches the old lorerim.com, so links from Discord and elsewhere keep working. Don't change a live page's address; if a file is renamed, set `slug` to the old name instead. If the user hasn't said which group it belongs in, or whether it's a guide or a support page, pick the obvious one and say so.

## Steps

1. **Write the content file.** Copy the structure of a similar existing page. The Markdown rules (also in `README.md`):
   - `## ` and `### ` headings make the Contents sidebar.
   - `#### ` headings make fold-out entries. Each runs until the next heading or a `---` line.
   - Numbered lists become step panels, and `> ` quotes become callouts (a bold first line makes a warning).
   - A bare YouTube URL on its own line becomes a video.
   - Internal links and images start with `/`, for example `/support/faqs/#some-heading` or `/img/guides/<id>-1.webp`.
   - Headings on one page must differ from each other, because two identical headings share one link.
   - Start with a `# Title` line, then the intro paragraph shown in the page header. Use the same title as in `docs.js`.
2. **Register it** in `docs.js` with `id`, `title`, a one-sentence `desc`, and either `image: true` or an `icon`. The icon must be a key of `PATHS` in `src/components/Icons.jsx`. To add a new one, write a 24×24 stroke path in the same thin style.

   Optional flags:
   - `search: true` adds a filter box over the entries (support pages only; guides rely on the nav search). Use it for long lists of `####` entries.
   - `open: true` shows the entries as open cards instead of fold-outs. Use it for short entries.
   - `kind: 'cards'` with `noun` makes a JSON card browser, like Food and Dolls. That needs `content/guides/<id>.json` instead of `.md`; copy `food.json` or `dolls.json` for the shape.

   - `kind: 'game'` is for the guides built from the imported game data in `content/game/` (Races, Perks, Food and so on). Adding one is code, not content: an adapter in `src/guides/game.js` (`BUILDERS` and `gameFiles`), an entry `src/game/<id>.jsx` copied from a sibling, then the steps below. There is no file in `content/guides/` for it.

   Order in the list is the order on the hub page.
3. **Pictures.** Convert each picture to WebP into `public/img/guides/` (or `public/img/support/`):
   - hub card: `py -3 .claude/skills/add-guide/webp.py <src> public/img/guides/card-<id>.webp --card` (16:9 crop, 900px wide);
   - pictures inside the page: `py -3 .claude/skills/add-guide/webp.py <src> public/img/guides/<id>-<n>.webp`;
   - a gallery (two or more pictures on one markdown line, nothing else on it): `webp.py <src> <out>.webp --gallery` for each, which writes the 1400px picture and its 640px `-sm.webp` thumbnail.

   Only use pictures the user supplied or that are already in the repo. If there is no card picture, use an `icon` instead of `image: true`.
4. **Generate the HTML**: `npm run gen:pages`. This writes `guides/<group>/<slug>/index.html`, which Vite picks up automatically, and removes generated pages that no longer match an entry. Then `npm run gen:og -- --only guides-<group>-<slug>` to draw its link preview picture (`public/img/og/`; the guide's hub card picture, `card-<id>.webp`, is its background, so make that first). Look at the picture, and commit both along with the rest.
5. **Check**: `npm run check:content`, then the check-site skill limited to the new page and its hub at both widths, with `--shots`, for example `-- --pages /guides/,/guides/<group>/,/guides/<group>/<slug>/ --shots`. Look at the screenshots.

   The nav search picks up new pages without any changes. Confirm it by searching for a word from the new page in the dev server, or by checking that `src/lib/searchData.js` still globs that content folder.

## Renaming or removing

- Renaming: rename the content file (and `card-<id>.webp`) and the `id`, but set `slug` to the old address so links keep working.
- Removing or moving between groups: change or delete the `docs.js` entry and the content file, then run `npm run gen:pages` and `npm run gen:og` (which removes stale preview pictures; a rename needs a new one). It deletes the stale generated page. Tell the user that the old address will stop working.
- Search `content/` for links to the old URL, or just run `npm run check:content`, which reports them.
