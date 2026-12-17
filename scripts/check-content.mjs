// Checks the site's content for mistakes the build does not catch:
//   - two headings on one page that would share one link (same anchor id)
//   - links to #anchors or pages that do not exist, and images missing from public/
//   - support/guide pages listed in docs.js without a content file or generated HTML (and the reverse)
//   - guides marked image: true without a hub card picture
//   - the imported game data in content/game/: missing files, cards that would share a link, perks that
//     require a perk that is not in their tree
// Run: npm run check:content   (exits with 1 if it finds errors; warnings alone do not fail it)
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { slugify } from '../src/lib/slug.js';
import { SUPPORT } from '../src/support/docs.js';
import { ALL_GUIDES, GUIDES, groupPath } from '../src/guides/docs.js';
import { PAGES, ogPath } from './pages.mjs';
import { DEITY_GROUPS, TRAIT_GROUPS, buildGame, deityKey, gameFiles } from '../src/guides/game.js';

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
  // The markdown shown above and below the cards (lead, after): its headings are anchors too.
  // So is the markdown of each path (`lead`, `after`: Skills & Levelling's parts).
  const md = [data.lead, data.after, ...(data.paths ?? []).flatMap((p) => [p.lead, p.after])].filter(Boolean).join('\n');
  for (const m of md.matchAll(/^#{2,3}\s+(.+?)\s*$/gm)) anchors.add(slugify(m[1]));
  // An atlas (New Lands): the gateway map, each land, each pin; every map picture must exist.
  if (data.atlas) {
    anchors.add(slugify(data.gatewayTitle ?? ''));
    for (const m of data.maps ?? []) for (const f of [m.src, m.small].filter(Boolean)) if (!existsSync(at('public', f))) err(rel(file), `map picture not found: public/${f}`);
    const mapIds = new Set((data.maps ?? []).map((m) => m.id));
    for (const l of data.lands ?? []) {
      for (const id of [l.id, `to-${l.id}`, `${l.id}-getting`, `${l.id}-map`, ...(l.pins ?? []).map((p) => p.id)]) {
        if (anchors.has(id)) err(rel(file), `two lands or pins have the id "${id}"`);
        anchors.add(id);
      }
      if (!l.title || !l.sum || !l.start || !(l.body || l.journal)) err(rel(file), `land "${l.id}" needs a title, sum, start, and a journal or body`);
      anchors.add(`${l.id}-quests`);
      anchors.add(`${l.id}-rewards`);
      anchors.add(`${l.id}-changes`);
      const qids = new Set((l.journal?.groups ?? []).flatMap((g) => g.quests.map((q) => q.id)));
      for (const r of l.rewards ?? []) {
        if (!r.name || !r.type) err(rel(file), `${l.title}: a reward needs a name and a type`);
        if (r.quest && !qids.has(r.quest)) err(rel(file), `${l.title}: reward "${r.name}" names quest "${r.quest}", which is not in its journal`);
      }
      for (const ch of l.changes ?? []) if (!['+', '-', '~'].includes(ch.op) || !ch.tag || !ch.t) err(rel(file), `${l.title}: a change needs an op (+, - or ~), a tag and a t`);
      for (const g of l.journal?.groups ?? []) {
        for (const id of [g.id, ...g.quests.map((q) => q.id)]) {
          if (anchors.has(id)) err(rel(file), `${l.title}: two groups, quests or pins have the id "${id}"`);
          anchors.add(id);
        }
        for (const q of g.quests) if (!q.name || !(q.sum || q.start || q.steps)) err(rel(file), `${l.title}: quest "${q.id}" needs a name and some text`);
      }
      if (l.map && !mapIds.has(l.map)) err(rel(file), `land "${l.id}": map "${l.map}" is not in maps`);
      if (l.gateway?.map && !mapIds.has(l.gateway.map)) err(rel(file), `land "${l.id}": gateway map "${l.gateway.map}" is not in maps`);
      if (l.image && !existsSync(at('public', l.image.replace(/^\//, '')))) err(rel(file), `picture not found for ${l.title}: public${l.image}`);
    }
  }
  // A journal guide (Quest Expansions): each group and each quest.
  if (data.journal) {
    if (data.startMap) anchors.add('start-map');
    if (data.board) {
      anchors.add(data.board.id);
      anchors.add('journal');
      const statuses = new Set(data.board.statuses.map((x) => x.id));
      const ids = new Set(data.groups.flatMap((g) => g.quests.map((q) => q.id)));
      for (const it of data.board.items) {
        if (anchors.has(it.id)) err(rel(file), `two board tiles have the id "${it.id}"`);
        anchors.add(it.id);
        if (!statuses.has(it.status)) err(rel(file), `${it.name}: status "${it.status}" is not one of the board's statuses`);
        if (it.entry && !ids.has(it.entry)) err(rel(file), `${it.name}: entry "${it.entry}" is not a quest in the journal`);
        if (!it.name || !it.t || !it.kind) err(rel(file), `board tile "${it.id}" needs a name, a kind and a t`);
      }
    }
    for (const g of data.groups ?? []) {
      if (anchors.has(g.id)) err(rel(file), `two groups or quests have the id "${g.id}"`);
      anchors.add(g.id);
      for (const q of g.quests ?? []) {
        if (anchors.has(q.id)) err(rel(file), `two groups or quests have the id "${q.id}"`);
        anchors.add(q.id);
        for (const k of ['name', 'place']) if (!q[k]) err(rel(file), `quest "${q.id}" has no ${k}`);
        if (!q.sum && !q.start) err(rel(file), `quest "${q.id}" needs a sum or a start`);
        if (q.image && !existsSync(at('public', q.image.replace(/^\//, '')))) err(rel(file), `picture not found for "${q.id}": public${q.image}`);
        if (q.at && data.startMap && !data.startMap.maps.some((m) => m.id === (q.map ?? data.startMap.maps[0].id))) err(rel(file), `quest "${q.id}": map "${q.map}" is not in startMap.maps`);
        if (q.kind && q.kind !== 'new') err(rel(file), `quest "${q.id}": kind should be "new" or left out`);
      }
    }
  }
  // A timeline guide (Main Quests): the start panel, each questline and each mod.
  if (data.timeline) {
    if (data.picker !== 'journal') anchors.add(slugify(data.startsTitle ?? ''));
    for (const l of data.lines ?? []) {
      anchors.add(l.id);
      for (const f of l.ranks?.figures ?? []) if (!existsSync(at('public', f.src ?? ''))) err(rel(file), `picture not found for ${l.title}'s gear: public/${f.src}`);
      for (const src of [].concat(l.banner ?? [])) if (!existsSync(at('public', src))) err(rel(file), `banner not found for ${l.title}: public/${src}`);
      for (const s of l.steps ?? []) {
        for (const m of s.mods ?? []) {
          if (anchors.has(m.id)) err(rel(file), `two entries have the id "${m.id}"`);
          anchors.add(m.id);
          if (!m.name || !m.tag || !m.body) err(rel(file), `"${m.id}" at "${s.quest}" needs a name, a tag and a body`);
        }
      }
    }
  }
  for (const c of data.categories ?? []) {
    const id = slugify(c.title ?? '');
    if (anchors.has(id)) err(rel(file), `two categories are called "${c.title}"`);
    anchors.add(id);
    if (!Array.isArray(c.items)) err(rel(file), `category "${c.title}" has no items list`);
    else
      c.items.forEach((it, i) => {
        if (!it?.name) err(rel(file), `item ${i + 1} in "${c.title}" has no name`);
        if (it?.id) anchors.add(it.id);
        for (const r of it?.rows ?? []) {
          if ((r.c === 'img' || r.c === 'figure') && !existsSync(at('public', r.src ?? ''))) {
            err(rel(file), `picture not found for "${it.name}": public/${r.src}`);
          }
          // photos rows (Player Homes): each picture and its -sm.webp thumbnail
          for (const p of r.c === 'photos' ? r.items ?? [] : []) {
            for (const src of [p.src ?? '', (p.src ?? '').replace(/\.webp$/, '-sm.webp')]) {
              if (!existsSync(at('public', src))) err(rel(file), `picture not found for "${it.name}": public/${src}`);
            }
          }
        }
      });
  }
  // A start picker (quiz): every card needs a fit, and each answer must be one of its question's options.
  if (data.quiz) {
    const options = new Map(data.quiz.questions.map((q) => [q.id, new Set(q.options.map((o) => o.v))]));
    for (const c of data.categories ?? []) {
      for (const it of c.items ?? []) {
        if (!it.fit) warn(rel(file), `${it.name} has no fit, so the picker never suggests it`);
        for (const [q, v] of Object.entries(it.fit ?? {})) {
          for (const x of [].concat(v)) {
            if (!options.has(q)) err(rel(file), `${it.name} answers ${q}, which is not a question`);
            else if (!options.get(q).has(x)) err(rel(file), `${it.name} answers ${q}: ${x}, which is not one of its options`);
          }
        }
      }
    }
  }
  // #<path id> chooses that path (added last: a path may share its id with its section's heading).
  for (const p of data.tabs ? [] : data.paths ?? []) anchors.add(p.id);
  pages.set(route, { file, md: JSON.stringify(data), anchors, json: true });
}

// A guide fed by the imported game data (kind: 'game'): built the same way the site builds it.
const GAME_DIR = at('content/game');
function addGame(route, id) {
  const where = 'content/game';
  const read = (name) => {
    const file = resolve(GAME_DIR, `${name}.json`);
    if (!existsSync(file)) return undefined;
    try {
      return JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
      err(rel(file), `is not valid JSON: ${e.message}`);
      return undefined;
    }
  };
  const index = read('perks/index') ?? {};
  const missing = gameFiles(id, index).filter((n) => !existsSync(resolve(GAME_DIR, `${n}.json`)));
  if (missing.length) {
    err(where, `the ${id} guide needs ${missing.map((n) => `${n}.json`).join(', ')}; run npm run import:lorerim`);
    return;
  }
  // The guide's entry script imports its files by name: every file game.js reads must be listed there.
  const entry = at('src/game', `${id}.jsx`);
  if (!existsSync(entry)) err(`src/guides/docs.js (${id})`, `a kind: 'game' guide needs an entry script: ${rel(entry)}`);
  else {
    const listed = [...readFileSync(entry, 'utf8').matchAll(/content\/game\/([^']+)\.json'/g)].map((m) => m[1]);
    const covers = (n) => listed.some((l) => l === n || (l.endsWith('/*') && n.startsWith(l.slice(0, -1))));
    for (const n of gameFiles(id, index)) if (!covers(n)) err(rel(entry), `does not import content/game/${n}.json, which the ${id} guide reads`);
  }
  let data;
  try {
    data = buildGame(id, read);
  } catch (e) {
    err(where, `the ${id} guide could not be built from the game data: ${e.message}`);
    return;
  }
  const anchors = new Set();
  const add = (anchor, what) => {
    if (anchors.has(anchor)) err(where, `${id} guide: ${what} would share the link #${anchor} with something else on the page`);
    anchors.add(anchor);
  };
  for (const c of data.categories) {
    add(slugify(c.title), `the section "${c.title}"`);
    for (const it of c.items) add(it.id, `"${it.name}" in ${c.title}`);
    for (const it of c.items) {
      for (const r of it.rows) {
        if ((r.c === 'img' || r.c === 'figure') && !existsSync(at('public', r.src))) err(where, `${id} guide: picture not found for "${it.name}": public/${r.src}`);
      }
    }
    for (const e of c.tree?.edges ?? []) {
      if (!c.items.some((it) => it.id === e.from)) err(where, `${id} guide: a perk in ${c.title} requires "${e.from}", which is not in that tree`);
    }
  }
  // With tabs, a path is one section and shares its link.
  for (const p of data.tabs ? [] : data.paths ?? []) {
    add(p.id, `the path card "${p.title}"`);
    if (p.img && !existsSync(at('public', p.img))) err(where, `${id} guide: picture not found for the "${p.title}" card: public/${p.img}`);
  }
  if (data.paths) {
    const shown = new Set(data.paths.flatMap((p) => p.categories));
    for (const c of data.categories) if (!shown.has(c.id)) err(where, `${id} guide: the section "${c.title}" is in none of the path cards, so it is never shown`);
  }
  if (!data.categories.length) err(where, `the ${id} guide has nothing to show`);
  if (id === 'blessings') {
    const listed = new Set(DEITY_GROUPS.flatMap((g) => g.deities.map(deityKey)));
    for (const d of read('deities')?.deities ?? []) {
      if (d.id !== 'none' && !listed.has(deityKey(d.name))) warn('src/guides/game.js', `the deity "${d.name}" is in no group of DEITY_GROUPS, so it is shown under Other Deities`);
    }
  }
  if (id === 'traits') {
    const listed = new Set(TRAIT_GROUPS.flatMap((g) => g.traits));
    for (const t of read('traits')?.traits ?? []) {
      if (t.id !== 'none' && !listed.has(t.id)) warn('src/guides/game.js', `the trait "${t.name}" (${t.id}) is in no group of TRAIT_GROUPS, so it is shown under ${TRAIT_GROUPS.at(-1).title}`);
    }
  }
  // The data is imported game text, not authored links, so the link checker below skips it.
  pages.set(route, { file: GAME_DIR, md: '', anchors, json: true });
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
    if (d.kind !== 'game' && !existsSync(file)) err(where, `no content file: ${rel(file)}`);

    const html = at(pathOf(d), 'index.html');
    if (!existsSync(html)) err(where, `no ${pathOf(d)}index.html; run npm run gen:pages`);
    else if (!readFileSync(html, 'utf8').includes(`data-doc="${d.id}"`)) {
      err(rel(html), `is out of date; run npm run gen:pages`);
    }

    const route = `/${pathOf(d)}`;
    if (d.kind === 'game') addGame(route, d.id);
    else if (d.kind === 'cards') addJson(route, file);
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
    const pics = [...line.matchAll(/(!?)\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)/g)];
    for (const m of pics) checkTarget(m[2], page, `${rel(page.file)}:${n}`, m[1] === '!');
    // A line of two or more pictures is a gallery: each .webp needs its -sm.webp thumbnail.
    const gallery = pics.length > 1 && pics.every((m) => m[1] === '!') && !line.replace(/!\[[^\]]*\]\([^)]*\)/g, '').trim();
    if (gallery) {
      for (const m of pics) {
        const thumb = m[2].replace(/\.webp$/, '-sm.webp');
        if (m[2].endsWith('.webp') && m[2].startsWith('/') && !existsSync(at('public', thumb.slice(1)))) {
          err(`${rel(page.file)}:${n}`, `gallery picture ${m[2]} has no thumbnail public${thumb}; make it with webp.py --gallery`);
        }
      }
    }
    for (const m of line.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) checkTarget(m[1], page, `${rel(page.file)}:${n}`, true);
  }
}

// ---- Link preview pictures ---------------------------------------------------------------

for (const p of PAGES)
  if (!existsSync(resolve(root, 'public', ogPath(p.dir))))
    warn(p.dir || 'home', `no link preview picture (public/${ogPath(p.dir)}): run npm run gen:og`);

// ---- Report -----------------------------------------------------------------------------

for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`error    ${e}`);
console.log(
  `\nChecked ${pages.size} pages: ${errors.length} error${errors.length === 1 ? '' : 's'}, ${warnings.length} warning${warnings.length === 1 ? '' : 's'}.`
);
process.exit(errors.length ? 1 : 0);
