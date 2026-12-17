// The site-wide search index, built in the browser from the same markdown and JSON the pages render.
// Loaded on demand (the first time someone uses the search box), so it costs nothing on page load.
import { url } from '../config.js';
import { slugify } from './slug.js';
import { SUPPORT } from '../support/docs.js';
import { ALL_GUIDES } from '../guides/docs.js';
import { buildGame } from '../guides/game.js';
import readme from '../../content/readme.md?raw';

const supportMd = import.meta.glob('../../content/support/*.md', { query: '?raw', import: 'default', eager: true });
const guideMd = import.meta.glob('../../content/guides/*.md', { query: '?raw', import: 'default', eager: true });
const guideJson = import.meta.glob('../../content/guides/*.json', { import: 'default', eager: true });
const gameJson = import.meta.glob('../../content/game/**/*.json', { import: 'default', eager: true });
const game = (name) => gameJson[`../../content/game/${name}.json`];
const byId = (files) => Object.fromEntries(Object.entries(files).map(([p, v]) => [p.match(/([^/]+)\.\w+$/)[1], v]));

/** Markdown -> plain text. */
const plain = (md) =>
  md
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/^\s*\|?[-:| ]+\|?\s*$/gm, '')
    .replace(/[*_`#|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** One page's markdown -> sections, split at its ##, ### and #### headings. */
function sections(md) {
  const out = [];
  let cur = { heading: '', id: '', lines: [] };
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^(#{1,4})\s+(.+?)\s*#*\s*$/);
    if (m && m[1].length > 1) {
      out.push(cur);
      const text = m[2].replace(/[*_`]/g, '');
      cur = { heading: text, id: slugify(text), lines: [] };
    } else if (!m) {
      cur.lines.push(line);
    }
  }
  out.push(cur);
  return out
    .map(({ heading, id, lines }) => ({ heading, id, text: plain(lines.join('\n')) }))
    .filter((s) => s.heading || s.text);
}

function build() {
  const pages = [];
  pages.push({ page: 'ReadMe', href: url('read-me/'), sections: sections(readme) });

  const sup = byId(supportMd);
  for (const d of SUPPORT) {
    if (sup[d.id]) pages.push({ page: d.title, group: 'Support', href: url(`support/${d.id}/`), desc: d.desc, sections: sections(sup[d.id]) });
  }

  const gmd = byId(guideMd);
  const gjson = byId(guideJson);
  for (const g of ALL_GUIDES) {
    const href = url(g.path);
    if (gmd[g.id]) {
      pages.push({ page: g.title, group: 'Guides', href, desc: g.desc, sections: sections(gmd[g.id]) });
    } else if (gjson[g.id] || g.kind === 'game') {
      // Data guides (Food, Dolls, and the game data guides): one section per card, linked to the card
      // if it has an id of its own, otherwise to its category.
      const data = g.kind === 'game' ? buildGame(g.id, game) : gjson[g.id];
      const secs = [{ heading: '', id: '', text: plain(data.intro || '') }, ...sections(data.lead || ''), ...(data.paths || []).flatMap((p) => [...sections(p.lead || ''), ...sections(p.after || '')]), ...sections(data.after || '')].filter((x, i) => i === 0 || x.heading);
      // An atlas (New Lands): one section per land, its walkthrough's headings, and its pins.
      for (const l of data.lands || []) {
        secs.push({ heading: l.title, id: l.id, text: plain([l.sum, l.start.reqs.join('. '), l.start.t, l.gateway?.name || ''].join('. ')) });
        for (const x of sections(l.body)) if (x.heading) secs.push({ ...x, heading: `${l.title}: ${x.heading}`, id: l.id });
        for (const g of l.journal?.groups || []) for (const q of g.quests) secs.push({ heading: `${q.name} (${l.title})`, id: q.id, text: plain([g.title, q.sum, q.start, ...(q.steps || []), ...(q.more || []).map((m) => m.t)].filter(Boolean).join('. ')) });
        if (l.rewards?.length) secs.push({ heading: `${l.title}: rewards`, id: `${l.id}-rewards`, text: plain(l.rewards.map((x) => `${x.name} (${x.type})`).join('. ')) });
        if (l.changes?.length) secs.push({ heading: `${l.title}: in LoreRim`, id: `${l.id}-changes`, text: plain(l.changes.map((x) => `${x.mod}: ${x.t}`).join('. ')) });
        for (const p of l.pins || []) secs.push({ heading: `${p.name} (${l.title})`, id: p.id, text: plain(`${p.kind || ''}. ${p.t || ''}`) });
      }
      // A journal guide (Quest Expansions): one section per quest.
      // Its board (Creation Club): one section per Creation, linked to its journal entry if it has one.
      for (const it of data.board?.items || []) secs.push({ heading: it.name, id: it.entry || it.id, text: plain(`${it.kind}. ${it.t}`) });
      for (const gr of data.groups || []) {
        for (const q of gr.quests) secs.push({ heading: q.name, id: q.id, text: plain([q.mod, `${q.place}, ${q.hold}`, q.sum, q.start || '', ...(q.steps || []), ...(q.more || []).map((m) => `${m.h}: ${m.t}`)].join('. ')) });
      }
      // A timeline guide (Main Quests): one section per questline and per mod.
      for (const l of data.lines || []) {
        secs.push({ heading: l.title, id: l.id, text: plain(`${l.start.reqs.join('. ')}. ${l.start.t}`) });
        if (l.ranks) secs.push({ heading: `${l.title}: ranks and guild gear`, id: l.id, text: plain([...l.ranks.items.map((r) => `${r.name} (${r.quest})`), ...l.ranks.gear.map((g) => `${g.piece}: ${g.t.replace(/\{(\d)\}/g, (_, i) => g.v?.[i]?.[0] ?? '')}`), l.ranks.boon || ''].join('. ')) });
        for (const s of l.steps) for (const m of s.mods || []) secs.push({ heading: m.name, id: m.id, text: plain(`${l.title}, ${s.quest}. ${m.sum} ${m.body}`) });
      }
      for (const c of data.categories || []) {
        for (const item of c.items || []) {
          const rows = (item.rows || [])
            .flatMap((r) => [r.t, ...(r.steps || []), ...(r.items || []).flatMap((x) => (typeof x === 'string' ? x : [x.name, x.t]))])
            .filter(Boolean)
            .join(' · ');
          secs.push({ heading: item.name, id: item.id || slugify(c.title), text: plain(`${c.title}. ${rows}`) });
        }
      }
      pages.push({ page: g.title, group: 'Guides', href, desc: g.desc, sections: secs });
    }
  }

  // Flatten: one searchable record per section, plus one per page.
  const records = [];
  for (const p of pages) {
    records.push({ page: p.page, group: p.group, heading: '', href: p.href, text: p.desc || p.sections[0]?.text || '' });
    for (const s of p.sections) {
      if (!s.heading) continue;
      records.push({ page: p.page, group: p.group, heading: s.heading, href: `${p.href}#${s.id}`, text: s.text });
    }
  }
  for (const r of records) {
    r.hay = `${r.page} ${r.heading} ${r.text}`.toLowerCase();
    r.head = `${r.page} ${r.heading}`.toLowerCase();
  }
  return records;
}

const RECORDS = build();

/** Best matches for a query: every word must appear; title and heading hits rank first. */
export function search(query, limit = 8) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored = [];
  for (const r of RECORDS) {
    if (!words.every((w) => r.hay.includes(w))) continue;
    let score = 0;
    for (const w of words) {
      if (r.heading.toLowerCase().startsWith(w)) score += 6;
      if (r.head.includes(w)) score += 4;
      score += Math.min(3, r.text.toLowerCase().split(w).length - 1);
    }
    if (!r.heading) score += 1; // a whole page edges out a passing mention
    scored.push({ r, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ r }) => ({ ...r, snippet: snippet(r.text, words) }));
}

/** ~140 characters of text around the first matching word. */
function snippet(text, words) {
  const low = text.toLowerCase();
  let at = -1;
  for (const w of words) {
    const i = low.indexOf(w);
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at < 0) return text.slice(0, 140) + (text.length > 140 ? '…' : '');
  const start = Math.max(0, at - 50);
  const end = Math.min(text.length, start + 140);
  return (start ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}
