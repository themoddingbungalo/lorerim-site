# LoreRim website

The website for [LoreRim](https://www.lorerim.com), a Wabbajack modlist for Skyrim Anniversary Edition. A static React site, styled after the Norden UI used in the list, and deployed to GitHub Pages.

## Editing content

You do not need to know React to change what the site says.

| What                          | Where                  | Format           |
| ----------------------------- | ---------------------- | ---------------- |
| The ReadMe / install guide    | `content/readme.md`    | Markdown         |
| Home page text                | `src/content/home.js`  | Plain text in JS |
| Links (Discord, nav, socials) | `src/config.js`        | JS               |
| Images                        | `public/img/`          | WebP             |

### The ReadMe (`content/readme.md`)

This is ordinary Markdown. Edit it on GitHub or in any editor, commit, and the site rebuilds itself.

- The first `# ` line is the page title, and the paragraph under it is the intro shown in the page header.
- `## ` and `### ` headings appear in the Contents sidebar automatically. Links to a heading use its text in lowercase with dashes, e.g. `[Updating](#updating-the-modlist)`.
- A numbered list (`1.`, `2.`, …) becomes a panel of numbered steps.
- A quote block (`> text`) becomes a callout. Start it with a bold word on its own line for a warning:

  ```markdown
  > **WARNING**
  >
  > Do not verify your game files.
  ```

- A YouTube link on a line of its own becomes an embedded video:

  ```markdown
  https://www.youtube.com/watch?v=nApuOZWp12c
  ```

- Tables, **bold**, `code` and links work as usual.

## Running it locally

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev      # dev server with live reload
npm run build    # production build into dist/
npm run preview  # serve the built dist/
```

## Deploying

`.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages on every push to `main`. One-time setup in the GitHub repository: **Settings → Pages → Source: GitHub Actions**.

The workflow passes the Pages base path to the build, so the site works both at `https://<user>.github.io/<repo>/` and on a custom domain. To use `lorerim.com`, set it under Settings → Pages → Custom domain and add a `public/CNAME` file containing the domain.

## How it is put together

React 19 + Vite, plain CSS, no router. Each page is its own HTML entry:

| URL        | HTML                | Entry script     | Page component         |
| ---------- | ------------------- | ---------------- | ---------------------- |
| `/`        | `index.html`        | `src/main.jsx`   | `src/pages/Home.jsx`   |
| `/readme/` | `readme/index.html` | `src/readme.jsx` | `src/pages/Readme.jsx` |

To add a page, create `<name>/index.html` and `src/<name>.jsx`, then register the HTML file in `vite.config.js`.

- **Links and asset paths** must go through `url()` from `src/config.js` (or `import.meta.env.BASE_URL`), never a hard-coded `/path`, so they survive the GitHub Pages base path.
- **Pages not rebuilt yet** (Guides, Support) link to the live site from `src/config.js`. Point them at the new pages as those are built.
- **Styles** are in `src/styles/`: `base.css` holds the design tokens and shared pieces, `home.css` and `readme.css` the pages.
- **Motion**: `src/components/Reveal.jsx` has the scroll reveals (`Reveal`, `Rise`, `Count`); `src/lib/scroll.js` is the one shared scroll listener behind the parallax and the pinned hero. Everything respects the reduced-motion system setting.
- **The 3D mark** in the hero is built in code (`src/components/heroScene.js`, three.js) from the same stroke list as the flat SVG logo (`src/components/emblemShape.js`), so there is no model file. It loads after first paint; without WebGL the SVG stays.

### Brand

The look follows Norden UI by Nithog: flat panels, 1px hairline borders, a muted monochrome palette and the Jost typeface (bundled through `@fontsource-variable/jost`).

| Token      | Value     | Use                         |
| ---------- | --------- | --------------------------- |
| `--bg`     | `#131315` | Page ground                 |
| `--panel`  | `#1B1B1E` | Panels and lists            |
| `--lift`   | `#26262A` | Hover and selected rows     |
| `--text`   | `#EBEBEB` | Headings and emphasis       |
| `--dim`    | `#C3C6C9` | Body text                   |
| `--muted`  | `#808080` | Secondary text              |
| `--accent` | `#76858D` | Norden's blue-grey accent   |
| `--gold`   | `#FFCC99` | The one warm note; warnings |
