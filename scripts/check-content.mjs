// Checks the site's content for mistakes the build does not catch:
//   - two headings on one page that would share one link (same anchor id)
//   - links to #anchors or pages that do not exist, and images missing from public/
//   - support/guide pages listed in docs.js without a content file or generated HTML (and the reverse)
//   - guides marked image: true without a hub card picture
// Run: npm run check:content   (exits with 1 if it finds errors; warnings alone do not fail it)
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { slugify } from '../src/lib/slug.js';
import { SUPPORT } from '../src/support/docs.js';
import { ALL_GUIDES, GUIDES, groupPath } from '../src/guides/docs.js';

const root = resolve(import.meta.dirname, '..');
const at = (...p) => resolve(root, ...p);
const rel = (p) => relative(root, p).replaceAll('\\', '/');

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}  ${msg}`);
const warn = (where, msg) => warnings.push(`${where}  ${msg}`);

const clean = (t) => t.replace(/[*_`]/g, '').trim();

/** Lines outside ``` fences, with their 1-based line numbers. */
function lines(md) {
  const out = [];
  let fenced = false;
  md.split(/\r?\n/).forEach((text, i) => {
    if (text.trimStart().startsWith('```')) fenced = !fenced;
    else if (!fenced) out.push({ text, n: i + 1 });
  });
  return out;
}

/** Anchor ids a markdown page renders: ## and ### headings, and #### fold-out entries. */
function anchorsOf(md, file) {
  const seen = new Map();
  for (const { text, n } of lines(md)) {
    const m = text.match(/^(#{2,4})\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const id = slugify(clean(m[2]));
    if (!id) {
      err(`${rel(file)}:${n}`, `heading "${m[2]}" has no letters or numbers, so it gets no link`);
      continue;
    }
    if (seen.has(id)) {
      err(`${rel(file)}:${n}`, `heading "${clean(m[2])}" has the same link (#${id}) as line ${seen.get(id)}; reword one of them`);
    } else seen.set(id, n);
  }
  return new Set(seen.keys());
}

// ---- Pages: route -> { file, anchors } -------------------------------------------------

const pages = new Map(); // '/support/faqs/' -> { file, md, anchors }

function addMd(route, file) {
  if (!existsSync(file)) return;
  const md = readFileSync(file, 'utf8');
  if (!md.trimStart().startsWith('# ')) err(`${rel(file)}:1`, 'the first line should be the "# " page title');
  pages.set(route, { file, md, anchors: anchorsOf(md, file) });
}

function addJson(route, file) {
  if (!existsSync(file)) return;
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    err(rel(file), `is not valid JSON: ${e.message}`);
    return;
  }
  const anchors = new Set();
  for (const c of data.categories ?? []) {
    const id = slugify(c.title ?? '');
    if (anchors.has(id)) err(rel(file), `two categories are called "${c.title}"`);
    anchors.add(id);
    if (!Array.isArray(c.items)) err(rel(file), `category "${c.title}" has no items list`);
    else c.items.forEach((it, i) => it?.name || err(rel(file), `item ${i + 1} in "${c.title}" has no name`));
  }
  pages.set(route, { file, md: JSON.stringify(data), anchors, json: true });
}

// The readme
const readmeFile = at('content/readme.md');
addMd('/read-me/', readmeFile);

// Support pages and guides, as listed in docs.js. `pathOf` gives a page's site path, e.g. 'guides/character/race/'.
function checkList(kind, list, contentFor, pathOf, extra = []) {
  const ids = new Set();
  for (const d of list) {
    const where = `src/${kind}/docs.js (${d.id})`;
    if (ids.has(d.id)) err(where, `the id "${d.id}" is listed twice`);
    ids.add(d.id);

    const file = contentFor(d);
    if (!existsSync(file)) err(where, `no content file: ${rel(file)}`);

    const html = at(pathOf(d), 'index.html');
    if (!existsSync(html)) err(where, `no ${pathOf(d)}index.html; run npm run gen:pages`);
    else if (!readFileSync(html, 'utf8').includes(`data-doc="${d.id}"`)) {
      err(rel(html), `is out of date; run npm run gen:pages`);
    }

    const route = `/${pathOf(d)}`;
    if (d.kind === 'cards') addJson(route, file);
    else addMd(route, file);
  }

  // Generated pages left behind after an entry was removed or renamed
  const expected = new Set([`${kind}/`, ...extra, ...list.map(pathOf)]);
  const walk = (dir) => {
    for (const d of readdirSync(at(dir), { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const sub = `${dir}${d.name}/`;
      if (existsSync(at(sub, 'index.html')) && !expected.has(sub)) {
        err(sub, `is not in src/${kind}/docs.js but would still be built; run npm run gen:pages to remove it`);
      }
      walk(sub);
    }
  };
  walk(`${kind}/`);
  return ids;
}

const GROUP_PATHS = GUIDES.map((g) => groupPath(g.id));
const supportIds = checkList('support', SUPPORT, (d) => at('content/support', `${d.id}.md`), (d) => `support/${d.id}/`);
const guideIds = checkList(
  'guides',
  ALL_GUIDES,
  (d) => at('content/guides', `${d.id}.${d.kind === 'cards' ? 'json' : 'md'}`),
  (d) => d.path,
  GROUP_PATHS
);
for (const g of GROUP_PATHS) if (!existsSync(at(g, 'index.html'))) err(g, 'group page is missing; run npm run gen:pages');
const slugs = new Set();
for (const d of ALL_GUIDES) {
  if (slugs.has(d.path)) err(`src/guides/docs.js (${d.id})`, `two guides share the address /${d.path}`);
  slugs.add(d.path);
}

// Content files that no page shows
for (const [dir, ids] of [['content/support', supportIds], ['content/guides', guideIds]]) {
  for (const f of readdirSync(at(dir))) {
    const id = f.replace(/\.(md|json)$/, '');
    if (f !== id && !ids.has(id)) warn(`${dir}/${f}`, `is not listed in docs.js, so no page shows it`);
  }
}

// Icons must exist in src/components/Icons.jsx
const iconSrc = readFileSync(at('src/components/Icons.jsx'), 'utf8');
const ICONS = new Set([...iconSrc.slice(iconSrc.indexOf('const PATHS')).matchAll(/^\s+['"]?([\w-]+)['"]?:\s*['"`]/gm)].map((m) => m[1]));
for (const [kind, list] of [['support', SUPPORT], ['guides', ALL_GUIDES]]) {
  for (const d of list) {
    if (d.icon && !ICONS.has(d.icon)) err(`src/${kind}/docs.js (${d.id})`, `icon "${d.icon}" is not in src/components/Icons.jsx`);
  }
}

// Guide hub cards
for (const g of ALL_GUIDES) {
  const where = `src/guides/docs.js (${g.id})`;
  if (g.image && !existsSync(at('public/img/guides', `card-${g.id}.webp`))) {
    err(where, `has image: true but public/img/guides/card-${g.id}.webp is missing`);
  }
  if (!g.image && !g.icon) warn(where, 'has neither image: true nor an icon; its hub card will be blank');
}

// ---- Links and images -------------------------------------------------------------------

const PAGE_ROUTES = new Set(['/', '/home/', '/support/', '/guides/', ...GROUP_PATHS.map((g) => `/${g}`), ...pages.keys()]);

function checkTarget(href, from, where, isImage) {
  if (/^(https?:|mailto:|tel:)/i.test(href)) return;
  if (href.startsWith('//')) return;

  if (href.startsWith('#')) {
    const id = decodeURIComponent(href.slice(1));
    if (!from.anchors.has(id)) err(where, `link to #${id}, but no heading on this page has that link`);
    return;
  }
  if (!href.startsWith('/')) {
    err(where, `"${href}" should start with / (a path inside this site) or https://`);
    return;
  }

  const [pathPart, hash] = href.split('#');
  const path = decodeURIComponent(pathPart.split('?')[0]);

  // A file in public/ (images, downloads)
  if (/\.[a-z0-9]+$/i.test(path)) {
    if (!existsSync(at('public', path.slice(1)))) err(where, `${isImage ? 'image' : 'file'} not found: public${path}`);
    return;
  }

  const route = path.endsWith('/') ? path : `${path}/`;
  if (!PAGE_ROUTES.has(route)) {
    err(where, `link to ${path}, but the site has no such page`);
    return;
  }
  if (route !== path) warn(where, `link to ${path} should end with a slash: ${route}`);
  if (hash && pages.has(route) && !pages.get(route).anchors.has(decodeURIComponent(hash))) {
    err(where, `link to ${route}#${hash}, but that page has no heading with that link`);
  }
}

for (const [, page] of pages) {
  if (page.json) {
    for (const m of page.md.matchAll(/\]\(([^)\s]+)\)/g)) checkTarget(m[1], page, rel(page.file), false);
    continue;
  }
  for (const { text, n } of lines(page.md)) {
    const line = text.replace(/`[^`]*`/g, ''); // inline code is not a link
    for (const m of line.matchAll(/(!?)\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)/g)) {
      checkTarget(m[2], page, `${rel(page.file)}:${n}`, m[1] === '!');
    }
    for (const m of line.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) checkTarget(m[1], page, `${rel(page.file)}:${n}`, true);
  }
}

// ---- Report -----------------------------------------------------------------------------

for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`error    ${e}`);
console.log(
  `\nChecked ${pages.size} pages: ${errors.length} error${errors.length === 1 ? '' : 's'}, ${warnings.length} warning${warnings.length === 1 ? '' : 's'}.`
);
process.exit(errors.length ? 1 : 0);
