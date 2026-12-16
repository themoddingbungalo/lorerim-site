// Turns the game data in content/game/ (written by `npm run import:lorerim`) into the shape the card
// browser renders: { legend, categories: [{ id, title, blurb, wide, tree, items: [{ id, name, badge, rows }] }] }.
//
// Plain JS with no Vite imports, so the site (the entries in src/game/), the nav search and
// scripts/check-content.mjs can all use it. `get(name)` returns one parsed file, e.g. get('races') or get('perks/block').
import { slugify } from '../lib/slug.js';
import foodPictures from './food-pictures.js';

/**
 * The files each guide reads, as names under content/game/ without ".json".
 * Keep the import list in src/game/<id>.jsx in step with this; check:content compares them.
 */
export function gameFiles(id, perkIndex = {}) {
  const trees = (ids) => ids.filter((s) => perkIndex[s]).map((s) => `perks/${perkIndex[s].replace(/\.json$/, '')}`);
  const common = ['manifest'];
  switch (id) {
    case 'races':
      return [...common, 'races', 'skills'];
    case 'birthsigns':
      return [...common, 'birthsigns'];
    case 'traits':
      return [...common, 'traits'];
    case 'blessings':
      return [...common, 'deities'];
    case 'supernatural':
      return [...common, 'supernatural', 'races', 'skills', 'perk-player-level-reqs', 'perks/index', ...trees(SUPERNATURAL_TREES)];
    case 'food':
      return [...common, 'food'];
    case 'perks':
      return [...common, 'skills', 'perk-player-level-reqs', 'perks/index', ...trees(Object.keys(perkIndex).filter((s) => !NOT_SKILL_TREES.includes(s)))];
    case 'destiny':
      return [...common, 'skills', 'perk-player-level-reqs', 'perks/index', ...trees(['destiny'])];
    default:
      return common;
  }
}

const SUPERNATURAL_TREES = ['vampire', 'werewolf', 'lich'];
/** The trees that are not skills: each has a guide of its own (Supernatural, Destiny). */
const NOT_SKILL_TREES = [...SUPERNATURAL_TREES, 'destiny'];
const RACE_ORDER = ['altmer', 'argonian', 'bosmer', 'breton', 'dunmer', 'imperial', 'khajiit', 'nord', 'orsimer', 'redguard'];
const real = (list) => (list || []).filter((x) => x.id !== 'none');
const filled = (t) => t && t.trim() && t.trim() !== '-';
const plural = (n, word) => `**${n}** ${word}${n === 1 ? '' : 's'}`;
/** "Name: what it does" -> "**Name** what it does". */
const lead = (t) => t.replace(/^([^:.]{2,40}):\s+/, '**$1** — ');
/** The data's own asterisks would read as bold or italic markers. */
const safe = (t) => String(t ?? '').replace(/\*/g, '∗');
const byName = (a, b) => a.name.localeCompare(b.name);

/** The key above a guide's cards: its counts and notes. (The list version is shown in the nav.) */
function legend(...extra) {
  return extra.map((t, i) => ({ k: 'hsc'[i % 3], t }));
}

// ---- Races ------------------------------------------------------------------------------

/** The skill groups of a race's starting-skill tree, in the order they are drawn. */
const SKILL_GROUPS = [
  ['combat', 'Combat'],
  ['magic', 'Magic'],
  ['stealth', 'Stealth'],
  ['crafting', 'Crafting'],
  ['utility', 'Utility'],
];
const ATTRS = [
  ['health', 'hp', 'Health'],
  ['magicka', 'mp', 'Magicka'],
  ['stamina', 'sp', 'Stamina'],
];
const pct = (v, max) => (max > 0 ? Math.round((v / max) * 100) : 0);

function races(get) {
  const skills = Object.fromEntries(get('skills').skills.map((s) => [s.id, s]));
  const list = real(get('races').races).sort((a, b) => a.name.localeCompare(b.name));
  // The meters are drawn against the best of all the races, so the cards compare at a glance.
  const best = (f) => Math.max(...list.map(f));
  const top = Object.fromEntries(ATTRS.map(([a]) => [a, { start: best((r) => r.startingAttributes[a]), regen: best((r) => r.regen[a]) }]));
  const items = list.map((r) => {
    const started = Object.entries(r.startingSkills || {}).filter(([id, v]) => v > 0 && skills[id] && skills[id].category !== 'special');
    const most = Math.max(0, ...started.map(([, v]) => v));
    const branches = SKILL_GROUPS.map(([cat, title]) => ({
      t: title,
      items: started
        .filter(([id]) => skills[id].category === cat)
        .sort((x, y) => y[1] - x[1] || skills[x[0]].name.localeCompare(skills[y[0]].name))
        .map(([id, v]) => ({ t: `${skills[id].name} ${v}`, skill: skills[id].name, v, major: v === most })),
    })).filter((b) => b.items.length);
    const n = RACE_ORDER.indexOf(r.id) + 1;
    return {
      id: slugify(r.name),
      name: r.name,
      rows: [
        n > 0 && { c: 'img', src: `img/guides/races-${n}.webp`, alt: r.name },
        { c: 'desc', t: safe(r.description) },
        {
          c: 'meters',
          items: ATTRS.map(([a, k, name]) => ({
            k,
            label: name,
            v: r.startingAttributes[a],
            pct: pct(r.startingAttributes[a], top[a].start),
            regen: r.regen[a],
            regenPct: pct(r.regen[a], top[a].regen),
            t: `${name} ${r.startingAttributes[a]}, regenerates ${r.regen[a]} per second`,
          })),
        },
        {
          c: 'figures',
          items: [
            { k: 'Unarmed damage', t: String(r.unarmedDamage) },
            { k: 'Carry weight', t: String(r.startingCarryWeight) },
          ],
        },
        branches.length > 0 && { c: 'skilltree', t: 'Starting skills', items: branches.flatMap((b) => b.items), branches },
        r.bonuses?.length > 0 && {
          c: 'traits',
          items: r.bonuses.map((b) => {
            const m = safe(b).match(/^([^:.]{2,40}):\s+([\s\S]*)$/);
            return m ? { name: m[1], t: m[2] } : { t: safe(b) };
          }),
        },
      ].filter(Boolean),
    };
  });
  return {
    legend: legend(plural(items.length, 'playable race')),
    // align: the picture, description, meters and figures line up across the cards in a row.
    categories: [{ id: 'races', title: 'Playable races', wide: true, align: 4, items }],
  };
}

// ---- Birthsigns and traits --------------------------------------------------------------

/** A birthsign's bonus, one effect per line; drawbacks (weaknesses, things you cannot do) marked. */
function signEffects(bonus) {
  return safe(bonus)
    .split(/(?<=[.,])\s+/)
    .map((s) => s.replace(/[.,]$/, '').trim())
    .filter(Boolean)
    .map((s) => ({
      k: /weakness|cannot|can't|chance to take \d+% more/i.test(s) ? 'down' : 'up',
      t: s[0].toUpperCase() + s.slice(1),
    }));
}

/** The facts in a birthsign's group sentence, as tags: its place in the sky and its season. */
function signTags(group) {
  const g = String(group ?? '');
  const charge = g.match(/one of the (\w+)'s Charges/);
  const season = g.match(/[Ss]eason is (?:the darkest month of )?([A-Z][\w']*(?: [A-Z][\w']*)*)/);
  return [
    charge ? { k: 'Constellation', t: `${charge[1]}'s Charge` } : /Guardian Constellation/.test(g) && { k: 'Constellation', t: 'Guardian' },
    season ? { k: 'Season', t: season[1] } : /no Season/i.test(g) && { k: 'Season', t: 'No season' },
  ].filter(Boolean);
}

function birthsigns(get) {
  const items = real(get('birthsigns').birthsigns).map((b) => ({
    id: slugify(b.name),
    name: b.name,
    rows: [
      // The pictures from the in-game birthsign menu (Sky Signs Thumbnails, Interface/SkySigns/doom<Id>Ability.dds).
      { c: 'figure', src: `img/guides/birthsigns/${b.id}.webp`, alt: `The ${b.name} constellation` },
      { c: 'tags', items: signTags(b.group) },
      filled(b.bonus) && { c: 'effects', items: signEffects(b.bonus) },
      // The lore: what the sign says of those born under it, then its place in the sky (the tags above, in full).
      (filled(b.description) || filled(b.group)) && { c: 'epigraph', items: [b.description, b.group].filter(filled).map(safe) },
    ].filter((r) => r && (!r.items || r.items.length)),
  }));
  return {
    legend: legend(plural(items.length, 'birthsign'), 'Chosen at character creation, and permanent'),
    // align: the picture, tags and effects line up across the cards in a row; the lore goes underneath.
    categories: [{ id: 'birthsigns', title: 'Birthsigns', align: 3, items }],
  };
}

/**
 * The Traits guide's sections, by playstyle (the game data has no groups). A trait missing from
 * here is shown under the last group, and check:content warns about it.
 */
export const TRAIT_GROUPS = [
  { id: 'combat', title: 'Combat', traits: ['bane-of-the-wicked', 'big-swing', 'blighted-fists', 'defiler', 'disbeliever', 'fatal-attraction', 'fencer', 'focused-combat', 'gambler', 'giantkin', 'good-natured', 'monk', 'old-fashioned', 'phalanx', 'soul-reaver'] },
  { id: 'archery', title: 'Archery', traits: ['disciplined', 'fast-shot', 'focused-precision'] },
  { id: 'under-pressure', title: 'Under pressure', blurb: 'Defence, and traits that change as the fight turns.', traits: ['adrenaline-rush', 'blood-warrior', 'bulwark', 'focused', 'introvert', 'iron-knees', 'pacifist', 'rage', 'unshakable'] },
  { id: 'magic', title: 'Magic', traits: ['acoustic-arcanist', 'autodidact', 'balanced-casting', 'blood-mage', 'drunken-mage', 'elemental-conduit', 'focused-magic', 'jack-of-all-spells', 'king-of-worms', 'plagued-mind', 'shehai', 'sunkissed', 'the-true-apprentice', 'touch-of-the-arcane', 'unbound-hands', 'wizard-s-wardrobe'] },
  { id: 'the-voice', title: 'The Voice', traits: ['dovah-tinvaak', 'silent-dovah', 'soul-embed', 'way-of-the-voice'] },
  { id: 'stealth', title: 'Stealth', traits: ['bad-natured', 'light-foot', 'lurker'] },
  { id: 'body-and-appetite', title: 'Body and appetite', traits: ['addict', 'au-naturel', 'glutton', 'marathon-runner', 'nosferatu', 'witcher'] },
  { id: 'nature', title: 'Nature', traits: ['angler', 'druid', 'swimmer'] },
  { id: 'speech-and-trade', title: 'Speech and trade', traits: ['dominating-will', 'hoarder', 'serene-presence'] },
  { id: 'growth-and-destiny', title: 'Growth and destiny', traits: ['heir-to-the-relic', 'master-of-destiny', 'master-of-one', 'quester', 'self-taught', 'skilled', 'wanderer'] },
];
const TRAIT_GROUP_OF = new Map(TRAIT_GROUPS.flatMap((g) => g.traits.map((t) => [t, g.id])));
export const traitGroupOf = (id) => TRAIT_GROUP_OF.get(id) ?? TRAIT_GROUPS.at(-1).id;

/** Wording that marks a part of a trait as a cost. */
const COST = [
  /\b(weaker|slower|worse|shorter|lacking|expensive|unrefined|never free|staggered|only applies)\b/i,
  /\b(deals?|do|does) \d+% less\b/i,
  /\btakes? \d+% more\b|\btakes? \d+% more \w+ damage/i,
  /\b(more vulnerable|weakness|cannot|can't|unable|will not|won't|don't gain|almost never|half as likely|opposite effect|rejects)\b/i,
  /\b(regenerate no|no (health|magicka) |provides no|offers no|deal no)\b/i,
  /\b(less|reduced) (health|magicka|stamina)|\bstart with \d+ less\b|^-\d+/i,
  /\b(is|are) reduced\b|\bremoved\b|\bdrain|\blose\b|\bhurt\b|\bonly benefit|\bonly \d+%|less (effective|powerful)/i,
  /\bcost \d+% more|more to cast|increasing prices|prices are \d+% worse|\bharder\b/i,
];
/** Parts the wording rules above would misread. */
const GAIN = [/effect of diseases on you is reduced/i, /shield bashes deal/i];
/** Where a single clause turns from benefit to cost, when no "but" says so. */
const TURN = { 'dovah-tinvaak': ', at ', 'jack-of-all-spells': ', expert' };

/**
 * A trait's rules as benefits and costs. The text is cut at sentences, "However" and ", but"; a
 * clause that turns in the middle ("…cost 60% less but are 40% weaker") stays whole as a benefit,
 * with `turn`, its costly tail. A clause that only sets up a choice ("Pick a resistance…") is a note.
 */
function traitRules(t) {
  // Two traits keep their rules in the description, one starts them there.
  const text = filled(t.bonus) ? (t.id === 'elemental-conduit' ? `${t.description} ${t.bonus}` : t.bonus) : t.description;
  const parts = safe(text)
    .split(/(?<=[.!])\s+/)
    .flatMap((s) => s.split(/,?\s+(?=however\b)|,\s+but\s+/i))
    .map((s) => s.replace(/^(however|but|additionally),?\s+/i, '').replace(/[.,;]+$/, '').trim())
    .filter(Boolean)
    .map((s) => s[0].toUpperCase() + s.slice(1));
  const notes = [];
  const gains = [];
  const costs = [];
  let costFirst = null;
  for (const s of parts) {
    if (/^(pick|you can choose)\b/i.test(s) && !/\d+%/.test(s)) {
      notes.push({ t: s });
      continue;
    }
    const at = TURN[t.id] && s.includes(TURN[t.id]) ? s.indexOf(TURN[t.id]) + 1 : s.search(/\s+but\s+/i) + 1;
    if (at > 0) {
      gains.push({ t: s.slice(0, at).trim().replace(/,$/, ''), turn: s.slice(at).trim() });
      continue;
    }
    const cost = !GAIN.some((r) => r.test(s)) && COST.some((r) => r.test(s));
    (cost ? costs : gains).push({ t: s });
    costFirst ??= cost;
  }
  // The blocks keep the text's order: a trait that leads with its cost (Quester: "Start with 50 less…",
  // then "Gain 2 of each…") still reads in sequence.
  return { notes, gains, costs, costFirst: !!costFirst };
}

/**
 * Flavour lines written for the site, for the traits the game gives none. The game's own line wins
 * if a later LoreRim version adds one.
 */
const TRAIT_FLAVOUR = {
  autodidact: 'No master, no school, no one to tell you that you are doing it wrong.',
  'balanced-casting': 'What you take from them, you give up yourself.',
  'big-swing': 'Every blow is meant to be the last.',
  'blood-warrior': 'You bleed easily, and you have plenty to spare.',
  bulwark: 'Plant your feet and let them come.',
  'dovah-tinvaak': 'You speak the tongue of dragons, if not with their force.',
  druid: 'The wild knows you as one of its own.',
  'drunken-mage': 'Your magic only flows when the mead does.',
  fencer: 'Quick, light and never where they expect.',
  focused: 'Panic is for other people.',
  'focused-combat': 'One weapon, mastered at the cost of all others.',
  'focused-magic': 'One school, studied at the expense of the rest.',
  'iron-knees': 'You took an arrow to the knee, and you were fine.',
  lurker: 'Nothing between you and the dark.',
  'marathon-runner': 'You were born to run, and not to stop.',
  monk: 'A staff, bare skin and discipline are all you need.',
  pacifist: 'You raise your hands only when there is no other way.',
  phalanx: 'Keep them at the point of your spear, and never turn your back.',
  'plagued-mind': 'Your dead serve long and drink deep of your power.',
  quester: 'You grow with every deed done.',
  'self-taught': 'Every book is a teacher, and you have read them all.',
  shehai: 'Your blade is your spirit, made solid.',
  skilled: 'You learn from books and teachers, not from the fight.',
  'soul-embed': "A dragon's soul, spent to make the world tremble.",
  'the-true-apprentice': 'You cast often, if not well.',
  'touch-of-the-arcane': 'Your magic is strongest close at hand.',
  wanderer: 'The road makes you stronger with every step.',
  'way-of-the-voice': 'The Voice is for worship, not for war.',
  witcher: 'Your body is a laboratory, and it has its limits.',
  'wizard-s-wardrobe': 'A proper wizard is never seen without the hat.',
  // These three keep their rules in the description, so it is not their flavour line.
  'elemental-conduit': 'Your magic answers to the sky.',
  'heir-to-the-relic': 'Your family left you more than a name.',
  'master-of-one': 'Perfect in one thing, and nothing else.',
};

/** Traits with no bonus text (and Elemental Conduit) keep their rules in the description, so it is no flavour line. */
const traitFlavour = (t) => {
  if (filled(t.bonus) && t.id !== 'elemental-conduit' && filled(t.description)) {
    return safe(t.description.replace(new RegExp(`^${t.name}:\\s*`, 'i'), ''));
  }
  return TRAIT_FLAVOUR[t.id] ?? null;
};

function traits(get) {
  const limit = get('manifest').limits?.traits;
  const items = real(get('traits').traits)
    .sort(byName)
    .map((t) => {
      const { notes, gains, costs, costFirst } = traitRules(t);
      const flavour = traitFlavour(t);
      return {
        group: traitGroupOf(t.id),
        id: slugify(t.name),
        name: t.name,
        rows: [
          // The pictures from the in-game traits menu (Interface/TraitPics/<ability editor ID>.dds, matched by spell name).
          { c: 'thumb', src: `img/guides/traits/${t.id}.webp`, alt: t.name },
          flavour && { c: 'epigraph', items: [flavour] },
          { c: 'tradeoff', notes, gains, costs, costFirst, t: [...notes, ...gains, ...costs].map((x) => [x.t, x.turn].filter(Boolean).join(' ')).join(' ') },
        ].filter(Boolean),
      };
    });
  return {
    legend: legend(plural(items.length, 'trait'), limit ? `Every character starts with **${limit}**` : null).filter((l) => l.t),
    categories: TRAIT_GROUPS.map((g) => ({
      id: g.id,
      title: g.title,
      blurb: g.blurb,
      wide: true,
      items: items.filter((it) => it.group === g.id).map(({ group, ...it }) => it),
    })).filter((c) => c.items.length),
  };
}

// ---- Deities (id blessings) --------------------------------------------------------------------------

// Wintersun groups its deities into pantheons; the game data does not say which, so it is listed here
// (as on the old lorerim.com Blessings page). A deity missing from this list is shown under Other
// Deities, and check:content warns about it.
export const DEITY_GROUPS = [
  { id: 'nine-divines', title: 'The Nine Divines', deities: ['Akatosh', 'Arkay', 'Dibella', 'Julianos', 'Kynareth', 'Mara', 'Stendarr', 'Talos', 'Zenithar'] },
  { id: 'elven-ancestors', title: 'Elven Ancestors', deities: ['Auriel', 'Jephre', 'Magnus', 'Phynaster', 'Syrabane', 'Trinimac', 'Xarxes', "Z'en"] },
  { id: 'yokudan-pantheon', title: 'The Yokudan Pantheon', deities: ['Leki', 'Morwha', 'Satakal', 'Tall Papa', 'HoonDing'] },
  { id: 'daedric-princes', title: 'The Daedric Princes', deities: ['Azura', 'Boethiah', 'Clavicus Vile', 'Hermaeus Mora', 'Hircine', 'Jyggalag', 'Malacath', 'Mehrunes Dagon', 'Mephala', 'Meridia', 'Molag Bal', 'Namira', 'Nocturnal', 'Peryite', 'Sanguine', 'Sheogorath', 'Vaermina'] },
  { id: 'khajiiti-pantheon', title: 'The Khajiiti Pantheon', deities: ['Rajhin', "Riddle'Thar"] },
  { id: 'tribunal', title: 'The Tribunal', deities: ['Almalexia', 'Sotha Sil', 'Vivec'] },
  { id: 'other-deities', title: 'Other Deities', deities: ['Baan Dar', 'Ebonarm', 'Mannimarco', 'Sai', 'Shor', 'Sithis', 'St. Alessia', 'All-Maker', 'Hist', 'Magna-Ge', 'Old Ways'] },
];
/** "the All-Maker" and "All-Maker" are one deity. */
export const deityKey = (name) => name.replace(/^the /i, '').toLowerCase();
const DEITY_GROUP_OF = new Map(DEITY_GROUPS.flatMap((g) => g.deities.map((d) => [deityKey(d), g.id])));
export const deityGroupOf = (name) => DEITY_GROUP_OF.get(deityKey(name)) ?? 'other-deities';

/** The playable races, as the deity data names them. */
const RACE_NAMES = ['Altmer', 'Argonian', 'Bosmer', 'Breton', 'Dunmer', 'Imperial', 'Khajiit', 'Nord', 'Orsimer', 'Redguard'];

/**
 * Who can follow a deity, as chips for the ten races (lit: can follow; gold: starts with it), and
 * the other ways in ("Anyone who has completed "X"") as notes under them.
 */
function followChips(d) {
  const parts = String(d.race ?? '').split(/\s*\/\s*/).filter(Boolean);
  const everyone = parts.some((p) => /^all$/i.test(p));
  const can = new Set(parts.filter((p) => RACE_NAMES.includes(p)));
  const starts = new Set(String(d.starting ?? '').split(/\s*\/\s*/).filter((p) => RACE_NAMES.includes(p)));
  const also = parts
    .filter((p) => !RACE_NAMES.includes(p) && !/^all$/i.test(p))
    .map((p) => {
      const quest = p.match(/"([^"]+)"/);
      if (quest) return `Or anyone who has completed **${safe(quest[1])}**`;
      if (/^diseased$/i.test(p)) return 'Or anyone with a disease';
      return safe(p);
    });
  return {
    // For the race picker above the cards (Browser.jsx): who can follow, who starts with it, and
    // whether there is a way in for anyone else (a quest, a disease).
    pick: { can: everyone ? RACE_NAMES : [...can], start: [...starts], other: also.length > 0 },
    c: 'chips',
    k: everyone ? 'Can follow · everyone' : 'Can follow',
    key: starts.size > 0 ? 'Starting deity' : null,
    t: [everyone ? 'Everyone' : safe(d.race), filled(d.starting) && `Starting deity for ${safe(d.starting)}`].filter(Boolean).join('. '),
    items: RACE_NAMES.map((r) => ({ t: r, on: everyone || can.has(r) || starts.has(r), start: starts.has(r) })),
    also,
  };
}

/** A deity's tenets, one per line: things to do, things never to do, and whom it favours. */
function tenets(text) {
  if (!filled(text)) return null;
  const items = safe(text)
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const fav = s.match(/^(.+?) (?:is|are) most deserving of (?:my|our) favou?r\.?$/i);
      if (fav) return { k: 'favour', t: fav[1] };
      if (/^(never|do not|don't)\b/i.test(s)) return { k: 'never', t: s };
      return { k: 'do', t: s };
    });
  return { c: 'tenets', k: 'Tenets', items };
}

function blessings(get) {
  const items = real(get('deities').deities)
    .sort((a, b) => a.name.replace(/^the /i, '').localeCompare(b.name.replace(/^the /i, '')))
    .map((d) => [d, followChips(d)])
    .map(([d, { pick, ...follow }]) => ({
      group: deityGroupOf(d.name),
      id: slugify(d.name),
      name: d.name.replace(/^the /, 'The '),
      badge: d.race === 'All' ? null : 'Restricted',
      pick,
      rows: [
        follow,
        filled(d.requirement) && !/^(none|race restricted)$/i.test(d.requirement) && { c: 'gate', t: `Requirement: ${safe(d.requirement)}` },
        // The three stages of worship: the shrine's blessing shows, the other two fold out.
        {
          c: 'ladder',
          items: [
            filled(d.shrine) && { k: 'Shrine', t: safe(d.shrine) },
            filled(d.follower) && { k: 'Follower', t: safe(d.follower) },
            filled(d.devotee) && { k: 'Devotee', t: safe(d.devotee) },
          ].filter(Boolean),
        },
        tenets(d.tenets),
        d.shrineLocations?.length > 0 && { c: 'places', k: 'Shrines', items: d.shrineLocations.map(safe) },
      ].filter((r) => r && (!r.items || r.items.length)),
    }));
  return {
    legend: legend(plural(items.length, 'deity').replace('deitys', 'deities'), 'Your race decides which you can start with'),
    // Choosing a race fades the deities it cannot follow and marks those it starts with.
    picker: { label: 'Your race', options: RACE_NAMES },
    categories: DEITY_GROUPS.map((g) => ({
      id: g.id,
      title: g.title,
      wide: true,
      items: items.filter((it) => it.group === g.id).map(({ group, ...it }) => it),
    })).filter((c) => c.items.length),
  };
}

// ---- Perk trees -------------------------------------------------------------------------

/** "Flavour text. [What it does]" -> the two halves. */
function perkText(description) {
  const m = String(description || '').match(/^([\s\S]*?)\s*\[([\s\S]+)\]\s*$/);
  return m ? { flavour: m[1].trim(), effect: m[2].trim() } : { flavour: '', effect: String(description || '').trim() };
}

/**
 * One perk tree -> a browser category. Ranks of one perk share a grid cell in the data; they become
 * one card (and one node in the diagram), with a row per rank.
 */
function treeCategory(tree, { title, blurb, levelReqs = {}, skillName, cost, unit, notes = {}, bands }) {
  const cells = new Map();
  for (const p of tree.perks) {
    const key = `${p.position.x},${p.position.y}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(p);
  }
  const rankOrder = (a, b) => a.skillReq - b.skillReq || a.id.localeCompare(b.id, 'en', { numeric: true });
  const stacks = [...cells.values()].map((s) => s.sort(rankOrder));
  const cardOf = new Map(); // any rank's id -> its card's id
  for (const s of stacks) for (const p of s) cardOf.set(p.id, s[0].id);
  const nameOf = new Map(tree.perks.map((p) => [p.id, p.name]));

  const reqLine = (p) =>
    [
      p.skillReq > 0 && `${skillName} ${p.skillReq}`,
      levelReqs[p.id] && `Level ${levelReqs[p.id]}`,
      p.costsPerkPoint === false && 'No perk point',
      notes[p.id],
    ].filter(Boolean);
  const links = (ids) => [...new Set(ids.map((id) => cardOf.get(id)).filter(Boolean))].map((id) => ({ t: nameOf.get(id), id }));
  // The perks that list a perk (any of its ranks) among their requirements.
  const leadsTo = (id) =>
    links(tree.perks.filter((p) => [...(p.prerequisites || []), ...(p.prerequisitesAny || [])].some((r) => cardOf.get(r) === id)).map((p) => p.id)).filter(
      (l) => l.id !== id
    );

  const items = stacks.map((s) => {
    const base = s[0];
    const all = links(base.prerequisites || []).filter((l) => l.id !== base.id);
    const any = links(base.prerequisitesAny || []).filter((l) => l.id !== base.id);
    const rows = [];
    if (all.length) rows.push({ c: 'needs', k: 'Requires', items: all });
    if (any.length) rows.push({ c: 'needs', k: any.length > 1 ? 'Requires one of' : 'Requires', items: any });
    const next = leadsTo(base.id);
    if (next.length) rows.push({ c: 'needs', k: 'Leads to', items: next });
    if (s.length > 1) {
      // Several ranks: one rung each, with what it takes and what it does. A flavour line every
      // rank shares is shown once, above them.
      const texts = s.map((p) => perkText(p.description));
      const shared = texts.every((x) => x.flavour && x.flavour === texts[0].flavour) ? texts[0].flavour : null;
      if (shared) rows.push({ c: 'desc', t: safe(shared) });
      rows.push({
        c: 'ranks',
        items: s.map((p, i) => ({
          k: `Rank ${i + 1}`,
          req: reqLine(p),
          flavour: !shared && texts[i].flavour ? safe(texts[i].flavour) : null,
          t: texts[i].effect ? safe(texts[i].effect) : null,
        })),
      });
    } else {
      const { flavour, effect } = perkText(base.description);
      const req = reqLine(base);
      if (req.length) rows.push({ c: 'rank', items: req });
      if (flavour) rows.push({ c: 'desc', t: safe(flavour) });
      if (effect) rows.push({ c: 'text', t: safe(effect) });
    }
    return {
      id: base.id,
      name: base.name,
      badge: s.length > 1 ? `${s.length} ranks` : null,
      sort: [base.skillReq, levelReqs[base.id] || 0, base.position.y * -1],
      pos: base.position,
      // On the tree: the skill level (or, with none, the player level) and whether it is free.
      req: base.skillReq > 0 ? String(base.skillReq) : levelReqs[base.id] ? `Lv ${levelReqs[base.id]}` : null,
      free: base.costsPerkPoint === false,
      parents: { all: all.map((l) => l.id), any: any.map((l) => l.id) },
      rows,
    };
  });

  const nodes = items.map((it) => ({ id: it.id, name: it.name, x: it.pos.x, y: it.pos.y, ranks: cells.get(`${it.pos.x},${it.pos.y}`).length, req: it.req, free: it.free }));
  const edges = items.flatMap((it) => [
    ...it.parents.all.map((from) => ({ from, to: it.id })),
    ...it.parents.any.map((from) => ({ from, to: it.id, any: true })),
  ]);
  items.sort((a, b) => a.sort[0] - b.sort[0] || a.sort[1] - b.sort[1] || a.sort[2] - b.sort[2] || a.name.localeCompare(b.name));
  for (const it of items) {
    delete it.sort;
    delete it.pos;
    delete it.parents;
    delete it.req;
    delete it.free;
  }
  return { id: tree.skillId, title, blurb, tree: { nodes, edges, cost, unit, bands }, items };
}

function perkTrees(get, skillIds) {
  const index = get('perks/index');
  const names = Object.fromEntries(get('skills').skills.map((s) => [s.id, s.name]));
  const levelReqs = get('perk-player-level-reqs') || {};
  return skillIds
    .filter((id) => index[id])
    .map((id) => ({ id, tree: get(`perks/${index[id].replace(/\.json$/, '')}`) }))
    .filter(({ tree }) => tree?.perks?.length)
    .map(({ id, tree }) => ({ id, tree, name: names[id] || tree.skillName, levelReqs }));
}

function perks(get) {
  const manifest = get('manifest');
  const ids = manifest.skills.filter((s) => !NOT_SKILL_TREES.includes(s));
  const categories = perkTrees(get, ids).map(({ tree, name, levelReqs }) => treeCategory(tree, { title: name, skillName: name, levelReqs }));
  const total = categories.reduce((n, c) => n + c.items.length, 0);
  return {
    legend: legend(plural(total, 'perk'), plural(categories.length, 'tree')),
    categories,
    // One tree at a time: the contents bar's tabs switch between them (Browser.jsx).
    tabs: true,
    paths: categories.map((c) => ({ id: slugify(c.title), title: c.title, categories: [c.id] })),
  };
}

// ---- Supernatural -----------------------------------------------------------------------

/** One game effect as a short label and value: { k: 'Frost resistance', v: '+25%', down, n }. */
function effectCell(e) {
  if (e.type === 'flag') return FLAG_NAMES[e.stat] ? { k: FLAG_NAMES[e.stat], v: 'Yes', n: 1 } : null;
  const k = STAT_NAMES[e.stat] || e.stat.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
  if (Math.abs(e.value) >= 1000) return { k, v: e.value > 0 ? 'Immune' : '—', n: Math.abs(e.value) };
  return { k, v: `${e.value > 0 ? '+' : '−'}${Math.abs(e.value)}${e.isPercent ? '%' : ''}`, down: e.value < 0, n: Math.abs(e.value) };
}

/**
 * The vampire stages side by side: a row per effect, a column per stage, and what every stage
 * shares said once. Detail lines that differ only in a number ("…reduced by 75%") become a row too.
 */
function vampireStages(stages) {
  const cols = stages.map((s) => ({ name: s.name, sub: safe(s.description.split(/\s+—\s+/)[0]), title: safe(s.description) }));
  const rows = new Map(); // key -> { k, cells[], down }
  const row = (key, k, down) => rows.get(key) ?? rows.set(key, { k, cells: stages.map(() => null), down }).get(key);
  stages.forEach((s, i) =>
    (s.effects || []).forEach((e) => {
      const c = effectCell(e);
      if (!c) return;
      const r = row(`${e.type}:${e.stat}`, c.k, c.down);
      r.cells[i] = c;
      r.down ||= c.down;
    })
  );
  // Detail lines: the same in every stage -> said once; differing by a number -> a row; in some only -> a row of ticks.
  const template = (t) => t.replace(/[.\s]+$/, '').replace(/\d+(?:\.\d+)?%?/, '{n}');
  const texts = new Map();
  stages.forEach((s, i) => (s.bonusDetails || []).forEach((t) => texts.set(template(t), [...(texts.get(template(t)) || []), { i, t }])));
  const always = [];
  for (const [tpl, seen] of texts) {
    if (seen.length === stages.length && seen.every((x) => x.t === seen[0].t)) {
      always.push({ t: safe(seen[0].t.replace(/[.\s]+$/, '')) });
      continue;
    }
    const by = tpl.match(/^(.*?)\s+(reduced|increased) by \{n\}$/i);
    const r = row(`detail:${tpl}`, safe(by ? by[1] : tpl.replace(/\s*\{n\}\s*/, ' ')), true);
    for (const { i, t } of seen) {
      const n = t.match(/\d+(?:\.\d+)?%?/)?.[0];
      r.cells[i] = by && n ? { v: `${/reduced/i.test(by[2]) ? '−' : '+'}${n}`, n: parseFloat(n), down: true } : { v: 'Yes', n: 1, down: true };
    }
  }
  const list = [...rows.values()].map((r) => {
    const max = Math.max(...r.cells.map((c) => c?.n || 0));
    return { k: r.k, down: r.down, cells: r.cells.map((c) => c && { v: c.v, pct: max ? Math.round((c.n / max) * 100) : 0 }) };
  });
  return {
    table: { c: 'stages', cols, rows: list, t: [...cols.map((c) => c.title), ...list.map((r) => r.k)].join(' ') },
    always: always.length > 0 && { c: 'tradeoff', notes: [], gains: [], costs: always, costTitle: 'At every stage' },
  };
}

/**
 * Vampirism as Sacrilege runs it (supernatural.json's vampirism.framework 'sacrilege'): a table of
 * the hunger stages, the blood power each unlocks, what every stage shares, and the ranks of age.
 */
function sacrilegeVampirism(v) {
  const stages = real(v.stages);
  const cols = stages.map((s) => ({ name: safe(s.name), sub: `Stage ${s.stage}`, title: safe(s.description) }));
  const effectRow = (stat) => {
    const cells = stages.map((s) => {
      const e = (s.effects || []).find((x) => x.stat === stat);
      return e ? effectCell(e) : null;
    });
    if (!cells.some(Boolean)) return null;
    const max = Math.max(...cells.map((c) => c?.n || 0));
    const k = cells.find(Boolean).k;
    return { k, down: cells.some((c) => c?.down), cells: cells.map((c) => c && { v: c.v, pct: max ? Math.round((c.n / max) * 100) : 0 }) };
  };
  const sunMax = Math.max(...stages.map((s) => s.sunlight?.points || 0));
  const rows = [
    effectRow('frostResist'),
    effectRow('fireResist'),
    stages.some((s) => s.sunlight?.points) && {
      k: 'Health, Magicka and Stamina in sunlight',
      down: true,
      cells: stages.map((s) => s.sunlight?.points && { v: `−${s.sunlight.points}`, pct: Math.round((s.sunlight.points / sunMax) * 100) }),
    },
  ].filter(Boolean);
  const powers = stages.filter((s) => s.power?.name);
  // The part of the sunlight text that every stage shares: "… do not recover while in Sunlight".
  const sunAlways = stages.map((s) => s.sunlight?.text?.split(/\s+and are reduced/i)[0]).find(Boolean);

  const always = v.always || [];
  const stat = always
    .flatMap((a) => a.effects || [])
    .map((e) => (e.type === 'flag' && e.stat === 'diseaseImmunity' ? { k: 'Disease immunity', v: 'Yes' } : effectCell(e)))
    .filter((c) => c && c.v !== '—');
  const line = (a) => ({ t: `**${safe(a.name)}** — ${safe(a.text).replace(/[.\s]+$/, '')}${a.scalesWithRank ? ' *(changes with rank)*' : ''}` });
  return [
    {
      id: 'vampirism-stages',
      name: 'The stages',
      rows: [
        { c: 'stages', cols, rows, t: [...cols.map((c) => `${c.name} ${c.title}`), ...rows.map((r) => r.k)].join(' ') },
        powers.length > 0 && {
          c: 'ranks',
          items: powers.map((s) => ({ k: safe(s.power.name), req: [`From ${safe(s.name)}`], t: safe(s.power.text) })),
        },
      ].filter(Boolean),
    },
    {
      id: 'vampirism-always',
      name: 'At every stage',
      rows: [
        stat.length > 0 && { c: 'statgrid', items: stat.map((c) => ({ k: c.k, v: c.v, down: c.down, t: `${c.k} ${c.v}` })) },
        {
          c: 'tradeoff',
          notes: [],
          gains: always.filter((a) => a.kind === 'gain').map(line),
          costs: [...always.filter((a) => a.kind === 'cost').map(line), sunAlways && { t: safe(sunAlways) }].filter(Boolean),
        },
      ].filter(Boolean),
    },
    v.ranks?.length > 0 && {
      id: 'vampirism-ranks',
      name: 'Ranks',
      rows: [
        { c: 'desc', t: 'A vampire also grows stronger with age. In game, the stage effect shows the hours left until the next rank.' },
        { c: 'ranks', items: v.ranks.map((r) => ({ k: safe(r.name), req: [`Rank ${r.rank}`], t: safe(r.text) })) },
      ],
    },
  ].filter(Boolean);
}

/** A curse's effects as tiles, and its detail lines as benefits and costs. */
function curseOverview(f, id) {
  const tiles = (f.effects || []).map(effectCell).filter((c) => c && c.v !== 'Immune' && c.v !== '—');
  const gains = [];
  const costs = [];
  for (const t of f.bonusDetails || []) {
    const named = t.match(/^([^:.]{2,40}):\s+(.+)$/);
    const text = named ? `**${safe(named[1])}** — ${safe(named[2])}` : safe(t);
    const bad = CURSE_DETAILS.find((d) => d.re.test(t))?.bad || /forced into|cannot|no passive|do not heal/i.test(t);
    (bad ? costs : gains).push({ t: text.replace(/[.\s]+$/, '') });
  }
  return {
    id: `${id}-overview`,
    name: f.name,
    rows: [
      filled(f.description) && { c: 'epigraph', items: [safe(f.description)] },
      tiles.length > 0 && { c: 'statgrid', items: tiles.map((c) => ({ k: c.k, v: c.v, down: c.down, t: `${c.k} ${c.v}` })) },
      filled(f.bonus) && { c: 'text', t: safe(f.bonus) },
      (gains.length > 0 || costs.length > 0) && { c: 'tradeoff', notes: [], gains, costs },
    ].filter(Boolean),
  };
}

/**
 * The phylactery's powers as a track of soul counts. A power's text is split into its flavour (the
 * opening sentences that state no rule) and what it does, which its own detail lines give if it has any.
 */
function phylactery(ph) {
  const rule = /\d|percent|you may now|you may call|\bgain\b|\bcast\b/i;
  const items = ph.thresholds.map((t) => {
    const sentences = safe(t.description).split(/(?<=[.!])\s+/);
    const cut = sentences.findIndex((s) => rule.test(s));
    const flavour = (cut < 0 ? sentences : sentences.slice(0, cut)).join(' ');
    const said = cut < 0 ? [] : sentences.slice(cut);
    const effects = t.bonusDetails?.length ? t.bonusDetails.map((d) => safe(d).replace(/[.\s]+$/, '')) : said.map((s) => s.replace(/[.\s]+$/, ''));
    // A power whose text states no rule is all flavour: shown as its text.
    return { id: slugify(t.name), n: t.souls, name: t.name, flavour: effects.length ? flavour : '', effects: effects.length ? effects : [flavour], t: `${t.name} ${t.description}` };
  });
  return { c: 'souls', max: ph.maxSouls, items, t: items.map((x) => x.t).join(' ') };
}

function supernatural(get) {
  const s = get('supernatural');
  const raceName = Object.fromEntries(get('races').races.map((r) => [r.id, r.name]));
  // A curse's racial bonuses: the bonus's name, its race as a tag.
  const racial = (bonuses, prefix) =>
    Object.entries(bonuses || {})
      .map(([race, b]) => {
        return {
          id: slugify(`${prefix} ${raceName[race] || race}`),
          name: b.name,
          rows: [
            { c: 'tags', items: [{ k: 'Race', t: raceName[race] || race }] },
            { c: 'text', t: safe(b.description) },
            b.bonusDetails?.length > 0 && { c: 'fx', items: b.bonusDetails.map(safe) },
          ].filter(Boolean),
        };
      })
      .sort((a, b) => a.rows[0].items[0].t.localeCompare(b.rows[0].items[0].t));
  const trees = Object.fromEntries(perkTrees(get, SUPERNATURAL_TREES).map((t) => [t.id, t]));
  const tree = (id, title, blurb) =>
    trees[id] && treeCategory(trees[id].tree, { title, blurb, skillName: trees[id].name, levelReqs: trees[id].levelReqs });

  const sacrilege = s.vampirism?.framework === 'sacrilege';
  const stages = real(s.vampirism?.stages);
  const vamp = !sacrilege && stages.length > 0 && vampireStages(stages);
  const curse = (id, title, f) => f && { id, title, full: true, items: [curseOverview(f, id)] };
  const ph = s.lichdom?.phylactery;
  const categories = [
    sacrilege && {
      id: 'vampirism',
      title: 'Vampirism',
      blurb:
        'The longer a vampire goes without feeding, the hungrier and weaker it gets: less resistant to frost, more to fire, and harder hit by the sun. Each hungrier stage also unlocks a blood power, which feeds the hunger further. Feeding brings you back to Sated.',
      full: true,
      items: sacrilegeVampirism(s.vampirism),
    },
    vamp && {
      id: 'vampirism',
      title: 'Vampirism',
      blurb: 'The longer a vampire goes without feeding, the further the stages advance.',
      full: true,
      items: [{ id: 'vampirism-stages', name: 'The stages compared', rows: [vamp.table, vamp.always].filter(Boolean) }],
    },
    { id: 'vampire-races', title: 'Vampire racial bonuses', wide: true, items: racial(s.vampirism?.racialBonuses, 'vampire') },
    tree('vampire', 'Vampire Lord perks'),
    curse('lycanthropy', 'Lycanthropy', real(s.lycanthropy?.forms)[0]),
    { id: 'werewolf-races', title: 'Werewolf racial bonuses', wide: true, items: racial(s.lycanthropy?.racialBonuses, 'werewolf') },
    tree('werewolf', 'Werewolf perks'),
    curse('lichdom', 'Lichdom', real(s.lichdom?.forms)[0]),
    ph?.thresholds?.length > 0 && {
      id: 'phylactery',
      title: 'Phylactery',
      blurb: `A lich grows by feeding souls to the phylactery, up to **${ph.maxSouls}**. Each power unlocks at the number of souls shown and stays.`,
      full: true,
      items: [{ id: 'phylactery-powers', name: 'Souls and powers', rows: [phylactery(ph)] }],
    },
    tree('lich', 'Lich perks'),
  ].filter((c) => c && c.items.length);
  const has = new Set(categories.map((c) => c.id));
  // The page opens on these three picture cards; choosing one shows its sections.
  // `img` is a picture under public/ (img/guides/supernatural-<id>.webp); without one, the card shows its icon.
  const paths = [
    { id: 'vampire-lord', title: 'Vampire Lord', icon: 'drop', img: 'img/guides/supernatural-vampire-lord.webp', desc: 'Vampirism stages, racial bonuses and the Vampire Lord perk tree.', categories: ['vampirism', 'vampire-races', 'vampire'] },
    { id: 'werewolf', title: 'Werewolf', icon: 'moon', img: 'img/guides/supernatural-werewolf.webp', desc: 'The curse of lycanthropy, racial bonuses and the werewolf perk tree.', categories: ['lycanthropy', 'werewolf-races', 'werewolf'] },
    { id: 'lich', title: 'Lich', icon: 'skull', img: 'img/guides/supernatural-lich.webp', desc: 'Lichdom, the powers of the phylactery and the lich perk tree.', categories: ['lichdom', 'phylactery', 'lich'] },
  ]
    .map((p) => ({ ...p, categories: p.categories.filter((id) => has.has(id)) }))
    .filter((p) => p.categories.length);
  return { legend: legend(), paths, categories };
}

// What the effects of a curse are called on its stats card.
const STAT_NAMES = {
  health: 'Health',
  magicka: 'Magicka',
  stamina: 'Stamina',
  carryWeight: 'Carry weight',
  unarmedDamage: 'Unarmed damage',
  armorRating: 'Armor rating',
  meleeDamage: 'Melee damage',
  moveSpeed: 'Movement speed',
  staminaRegen: 'Stamina regeneration',
  healthRegen: 'Health regeneration',
  magickaRegen: 'Magicka regeneration',
  fireResist: 'Fire resistance',
  frostResist: 'Frost resistance',
  shockResist: 'Shock resistance',
  poisonResist: 'Poison resistance',
  diseaseResist: 'Disease resistance',
  magicResist: 'Magic resistance',
  potionEffectiveness: 'Potion effectiveness',
  detectDifficulty: 'Sneak',
};
const FLAG_NAMES = { waterbreathing: 'Waterbreathing', strongStomach: 'Strong stomach', rawFood: 'Can eat raw food' };

// Known curse detail lines; `bad` marks a drawback (curseOverview sorts them into benefits and costs).
const CURSE_DETAILS = [
  { re: /immune to disease and poison/i, name: 'Disease & poison immunity' },
  { re: /immune to (all )?diseases?/i, name: 'Disease immunity' },
  { re: /silver and holy/i, name: 'Silver & holy weakness', bad: true },
  { re: /silent dovah/i, name: 'Trait restriction', bad: true },
  { re: /passive health regeneration/i, name: 'No natural regeneration', bad: true },
  { re: /healing spells and potions/i, name: 'No mortal healing', bad: true },
  { re: /resurrect/i, name: 'Phylactery resurrection' },
];

// ---- Food -------------------------------------------------------------------------------

// The importer gives facts (keywords, effects); which section a dish sits in is decided here, by
// what it does first and then by its name.
const FOOD_SECTIONS = [
  { id: 'soups', title: 'Soups & Stews', blurb: 'Soups and stews restore **cold** as well as hunger, and give a short **warmth** buff. Many can be heated with troll fat for more of both.' },
  { id: 'meat', title: 'Meat & Game', blurb: 'Roasted meat. Most of it can also be cooked over a campfire.' },
  { id: 'fish', title: 'Fish & Seafood' },
  { id: 'bread', title: 'Breads, Pies & Dumplings' },
  { id: 'sweet', title: 'Sweets & Treats' },
  { id: 'misc', title: 'Produce, Cheese & Oddities' },
  { id: 'drinks', title: 'Drinks', blurb: 'Brewed at a cooking pot. Alcohol raises armor rating and health, then slows stamina and magicka regeneration for longer than the buff lasts. Listed weakest first.' },
];
const SOUP = /\b(soup|stew|chowder|bisque|broth|fondue|potage|porridge)\b/i;
const FISH = /(fish|\b(mudcrab|salmon|angler|lyretail|anthias|trout|perch|carp|pike|clams?|crab|pollywog|daggermouth|cod|eel|herring|mackerel|scallop|oyster|mussel|shrimp|squid|seafood|char|grayling|bass))\b/i;
const SWEET = /\b(sweet|treat|cake|tart|taffy|juice|honey|candy|cookie|pudding|creme|jam)\b/i;
const BREAD = /\b(bread|pie|dumpling|loaf|bun|pastry|biscuit|muffin|crostata|quiche)\b/i;

export function foodSection(dish) {
  if (dish.strength != null || dish.keywords.some((k) => k.startsWith('Alcohol'))) return 'drinks';
  if (dish.heated || SOUP.test(dish.name)) return 'soups';
  if (FISH.test(dish.name)) return 'fish';
  if (SWEET.test(dish.name)) return 'sweet';
  if (BREAD.test(dish.name)) return 'bread';
  if (dish.keywords.includes('FoodMeat')) return 'meat';
  return 'misc';
}

const ingredients = (r) => r.ingredients.map((i) => `${i.count}× ${safe(i.name)}`).join(', ');
const stations = (r) => r.stations.join(' or ');
const warmthText = (w) => `**${w.amount} warmth** for ${w.seconds}s`;

function food(get) {
  const data = get('food');
  const items = data.items.map((d) => {
    const cold = d.cold != null && `**${d.cold}** cold${d.heated?.cold != null ? ` → **${d.heated.cold}** heated` : ''}`;
    const rows = [
      // Rendered from the dish's world model by tools/armor-renders (foods.json); check:content
      // reports a dish without one, e.g. after an import adds a dish (rerun food-list.mjs and render).
      // Dishes that share a model share its picture (food-pictures.js, written by the render).
      { c: 'figure', src: `img/guides/food/${foodPictures[slugify(d.name)] ?? slugify(d.name)}.webp`, alt: d.name },
      d.recipes.length === 1
        ? { c: 'ing', t: `${ingredients(d.recipes[0])} · ${stations(d.recipes[0])}` }
        : { c: 'alts', items: d.recipes.map((r, i) => ({ k: `Recipe ${i + 1}`, t: `${ingredients(r)} · ${stations(r)}` })) },
      {
        c: 'stats',
        items: [
          d.hunger != null && { k: 'h', t: `**${d.hunger}** hunger` },
          d.stamina != null && { k: 's', t: `**${d.stamina}** stamina` },
          cold && { k: 'c', t: cold },
        ].filter(Boolean),
      },
      d.effects.length > 0 && { c: 'fx', items: d.effects.map(safe) },
      d.heated?.effects && { c: 'note', t: `Heated instead: ${d.heated.effects.map(safe).join(' ')}` },
      ...(d.traitEffects || []).map((t) => ({ c: 'note', t: `With the ${t.trait} trait: ${t.effects.map(safe).join(' ')}` })),
      d.warmth && {
        c: 'warmth',
        items: [warmthText(d.warmth), d.heated?.warmth && `heated with 1× Troll Fat: ${warmthText(d.heated.warmth)}`].filter(Boolean),
      },
      d.penalty && { c: 'penalty', t: safe(d.penalty) },
    ].filter((r) => r && (r.c !== 'stats' || r.items.length));
    return {
      section: foodSection(d),
      strength: d.strength,
      id: slugify(d.name),
      name: d.name,
      badge: d.strength != null ? `Strength ${d.strength}` : d.heated ? 'Heatable' : null,
      rows,
    };
  });
  const h = data.hunger;
  const sizes = [h.VerySmall, h.Small, h.Medium, h.Large].filter((n) => n != null).join(', ');
  return {
    // Laid out as a roster (components/Roster.jsx): a list of dishes beside the chosen one, filtered by effect.
    roster: 'food',
    legend: [
      { k: 'v', t: `**${items.length}** dishes` },
      { k: 'h', t: `**Hunger** restored: ${sizes}, depending on the dish` },
      { k: 's', t: '**Stamina** restored out of combat' },
      { k: 'c', t: '**Cold** restored; the second value is when heated' },
      { k: 'w', t: '**Warmth** buff, and the heated one' },
    ],
    categories: FOOD_SECTIONS.map((s) => ({
      ...s,
      items: items
        .filter((it) => it.section === s.id)
        .sort((a, b) => (s.id === 'drinks' ? (a.strength ?? 0) - (b.strength ?? 0) : 0) || a.name.localeCompare(b.name))
        .map(({ section, strength, ...it }) => it),
    })).filter((c) => c.items.length),
  };
}

/** The character levels at which a destiny point is given: one each, seven in all. */
const DESTINY_POINT_LEVELS = [1, 5, 10, 15, 20, 25, 30];

/**
 * How many destiny perks you must own to take each perk, itself included: everything it requires,
 * and the cheapest of any "one of" choices. That number of points is what decides its level.
 */
function destinyPoints(perks) {
  const by = new Map(perks.map((p) => [p.id, p]));
  const memo = new Map();
  const owned = (id) => {
    if (memo.has(id)) return memo.get(id);
    const p = by.get(id);
    let set = new Set([id]);
    for (const r of p?.prerequisites || []) if (by.has(r)) for (const x of owned(r)) set.add(x);
    const any = (p?.prerequisitesAny || []).filter((r) => by.has(r));
    if (any.length) set = any.map((r) => new Set([...set, ...owned(r)])).reduce((a, b) => (b.size < a.size ? b : a));
    memo.set(id, set);
    return set;
  };
  return Object.fromEntries(perks.map((p) => [p.id, owned(p.id).size]));
}

/** The Destiny tree, on a page of its own. */
function destiny(get) {
  const categories = perkTrees(get, ['destiny']).map(({ tree, name, levelReqs }) => {
    const points = destinyPoints(tree.perks);
    const levelOf = (n) => DESTINY_POINT_LEVELS[n - 1];
    // The earliest level each perk can be taken at, shown in the selected perk's bar.
    const reqs = { ...levelReqs };
    for (const [id, n] of Object.entries(points)) if (levelOf(n)) reqs[id] = levelOf(n);
    // One band per row of the tree, where every perk on the row is the same number of points away
    // (in today's tree, each row is one more point away); a row that mixes them gets no band.
    const rows = new Map();
    for (const p of tree.perks) rows.set(p.position.y, [...(rows.get(p.position.y) || []), points[p.id]]);
    const bands = [...rows]
      .filter(([, ns]) => ns.every((n) => n === ns[0]))
      .map(([y, ns]) => ({ y, label: levelOf(ns[0]) ? `Lv ${levelOf(ns[0])}` : 'Out of reach', sub: plural(ns[0], 'pt').replace(/\*/g, '') }));
    return treeCategory(tree, {
      title: `The ${name} tree`,
      skillName: name,
      levelReqs: reqs,
      notes: Object.fromEntries(Object.entries(points).map(([id, n]) => [id, `${n} destiny ${n === 1 ? 'point' : 'points'} in all`])),
      bands,
      blurb: `Destiny perks are bought with destiny points, not perk points: you get one at level ${DESTINY_POINT_LEVELS.slice(0, -1).join(', ')} and ${DESTINY_POINT_LEVELS.at(-1)}, ${DESTINY_POINT_LEVELS.length} in all. Each row of the tree is one more point away, so the level beside it is the earliest you can take its perks. A perk with several lines leading to it needs only one of them.`,
      cost: 'Costs a destiny point',
      unit: 26,
    });
  });
  const total = categories.reduce((n, c) => n + c.items.length, 0);
  return { legend: legend(plural(total, 'perk'), plural(DESTINY_POINT_LEVELS.length, 'destiny point')), categories };
}

const BUILDERS = { races, birthsigns, traits, blessings, supernatural, perks, destiny, food };

/** The browser data for one game guide. */
export function buildGame(id, get) {
  const build = BUILDERS[id];
  if (!build) throw new Error(`No game data adapter for the guide "${id}"`);
  return build(get);
}

export const GAME_GUIDES = Object.keys(BUILDERS);
