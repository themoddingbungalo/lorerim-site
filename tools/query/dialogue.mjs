/**
 * What the Expanded Followers say, read from their plugins: how many voiced lines each has, who
 * they banter with, who has lines about them, which quests they comment on and which places they
 * react to. Writes it as the `dialogue` field of each follower in
 * content/guides/expanded-followers.json (the rest of the file is hand-written and left alone).
 *
 *   node tools/query/dialogue.mjs [--dry-run] [--verbose] [--install <LoreRim>]
 *
 *   --dry-run  print the summary, write nothing
 *   --verbose  also print each follower's quests one by one, and the scenes behind each banter
 *   --pairs    instead, list every pair of followers in the Followers guide who have scenes together
 *              or lines about each other, with the plugins they come from (to check the guides' text)
 *
 * How it decides (read the summary it prints after a LoreRim update; the rules are heuristics):
 * - A line (INFO) belongs to whoever its conditions say speaks it: its Speaker, a GetIsID or
 *   GetIsAliasRef on the subject, the same on its quest, the actor of the scene that plays it, or
 *   else the follower whose mod the plugin is. "Lines" counts the responses (NAM1) in those INFOs.
 * - Banter: a scene with two or more actors, one of them this follower and another a follower in
 *   the Followers guide who is in the list. Actors are found from the scene quest's aliases (unique
 *   actor, forced reference, a GetIsID fill condition) or, for aliases a script fills, the alias's
 *   name ("HD1Gore" is Gore). Scenes for followers the list doesn't have (Remiel's Zora, Val...)
 *   never play, and are left out.
 * - Remarks: one-sided lines. Follower Dialogue Expansion's "FDE <A> <B>.esp" add-ons give A lines
 *   about B. A line with a condition on another follower (GetIsID on its target, or any condition run
 *   on their placed reference) that also says their name is to or about them. The name is needed:
 *   most such conditions check that the other follower is not there.
 * - Quests: the named (journal) quests from other mods and the game that a follower's lines check
 *   (GetStage, GetStageDone, GetQuestRunning, GetQuestCompleted...), counted in lines, grouped by
 *   questline from the editor ID (MQ: main quest, DLC1: Dawnguard...).
 * - Places: the locations their lines check (GetInCurrentLoc), most lines first; not Tamriel itself.
 */
import { closeSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";
import { basename, extname } from "node:path";
import { inflateSync } from "node:zlib";
import { parseMasters, resolveFormIdentity } from "../import/lib/formid.mjs";
import { parseSubrecords, zstring } from "../import/lib/raw-records.mjs";
import { Vfs } from "../armor-renders/lib/vfs.mjs";
import { install, records } from "./lib.mjs";

const argv = process.argv.slice(2);
const DRY = argv.includes("--dry-run");
const VERBOSE = argv.includes("--verbose");
const GUIDE = "content/guides/expanded-followers.json";
const ROSTER = "content/guides/followers.json";

/** Each expanded follower: their NPC records, and the plugins that are their mod (for lines no condition assigns). */
const FOLLOWERS = {
  serana: { npc: ["dawnguard.esm|2b6c"], mod: /^Serana(DialogueExpansion|CureQuestPlus|sTombBloodCurse)/i },
  katana: { npc: ["katana.esp|5900"] },
  megara: { npc: ["katana.esp|8e6c1e"] },
  shale: { npc: ["katana.esp|8283eb"] },
  auri: { npc: ["018auri.esp|d63"], mod: /^(018Auri|SGT - Auri)/i },
  inigo: { npc: ["inigo.esp|d62"], mod: /^(Inigo|SkyrimsGotTalent-Bards_inigo)/i },
  lucien: { npc: ["lucien.esp|5900"], mod: /^Lucien/i },
  remiel: { npc: ["hlioremi.esp|5900"], mod: /^HLIORemi/i },
  gore: { npc: ["gore.esp|d63", "gore.esp|e0657e"], mod: /^(GORE|Gore - |Press E to heal Gore)/i },
  othriel: { npc: ["ksws07_quest.esm|2039"], mod: /^ksws07/i },
  taliesin: { npc: ["00taliesin.esp|5905"], mod: /^00Taliesin/i },
  "the-welkynar-knight": { npc: ["ksws04_quest.esp|800"], mod: /^ksws04/i },
};
/**
 * The plugins read: the followers' mods, their patches and add-ons, and the other followers' dialogue
 * expansions (Follower Dialogue Expansion, More to Say's follower banter, Teldryn's Extended
 * Hireling Dialogue, Moira, the House of Horrors expansion).
 */
const PLUGINS = /serana|katana|auri|inigo|lucien|remi|gore|ksws0|taliesin|^fde |^mtsfollowerbanter|^Extended Hireling Dialogue|^MoiraFollowerMod|^HouseOfHorrorsQuestExpansion|^(Eola|FuraB|Sapphire)DF\.esp$/i;

/** Questline of a quest, from its editor ID and plugin. */
const QUESTLINES = [
  [/^MQ/, "Main quest"],
  [/^DLC1/, "Dawnguard"],
  [/^DLC2/, "Dragonborn"],
  [/^(C0|C\d|CR\d)/, "Companions"],
  [/^MG/, "College of Winterhold"],
  [/^TG/, "Thieves Guild"],
  [/^DB/, "Dark Brotherhood"],
  [/^CW/, "Civil War"],
  [/^DA\d/, "Daedric quests"],
  [/^cc/i, "Creation Club"],
];
const VANILLA = new Set(["skyrim.esm", "update.esm", "dawnguard.esm", "hearthfires.esm", "dragonborn.esm"]);
const questline = (edid, plugin) => QUESTLINES.find(([re]) => re.test(edid))?.[1] ?? (VANILLA.has(plugin) ? "Side quests" : "Other mods");

// ---------------------------------------------------------------------------------------------
// Reading

const inst = install(argv);
const vfs = new Vfs(inst);

function read(fd, length, position) {
  const b = Buffer.alloc(length);
  const got = readSync(fd, b, 0, length, position);
  return got === length ? b : b.subarray(0, got);
}

/** Records of the wanted types in one plugin; an INFO gets `parent`, its topic. `descend`: top groups to open. */
function readPlugin(path, pluginName, wanted, descend = wanted) {
  const owner = pluginName.toLowerCase();
  const fd = openSync(path, "r");
  const out = [];
  try {
    const head = read(fd, 24, 0);
    const tes4 = read(fd, 24 + head.readUInt32LE(4), 0);
    const masters = parseMasters(tes4);
    const localized = (head.readUInt32LE(8) & 0x80) !== 0;
    const walk = (start, end, parent) => {
      let at = start;
      while (at + 24 <= end) {
        const h = read(fd, 24, at);
        if (h.length < 24) return;
        const type = h.toString("ascii", 0, 4);
        const size = h.readUInt32LE(4);
        if (type === "GRUP") {
          const groupType = h.readInt32LE(12);
          // Group type 7 holds a topic's INFOs, and is labelled with the topic.
          const p = groupType === 7 ? resolveFormIdentity(owner, masters, h.readUInt32LE(8)) : parent;
          if (groupType !== 0 || descend.has(h.toString("ascii", 8, 12))) walk(at + 24, at + size, p);
          at += size;
          continue;
        }
        if (wanted.has(type)) {
          const flags = h.readUInt32LE(8);
          let data = read(fd, size, at + 24);
          try {
            if (flags & 0x40000) data = inflateSync(data.subarray(4));
            const subs = parseSubrecords(data);
            const identity = resolveFormIdentity(owner, masters, h.readUInt32LE(12));
            out.push({ type, flags, identity, edid: zstring(subs.find((s) => s.type === "EDID")?.data), plugin: pluginName, masters, localized, parent, subs });
          } catch {
            // A record that doesn't inflate is skipped.
          }
        }
        at += 24 + size;
      }
    };
    walk(tes4.length, Infinity, null);
  } finally {
    closeSync(fd);
  }
  return out;
}

/** A plugin's string table (.STRINGS for names, .ILSTRINGS for dialogue), id -> text. */
const tables = new Map();
function table(plugin, ext) {
  const key = `${plugin}.${ext}`.toLowerCase();
  if (tables.has(key)) return tables.get(key);
  const map = new Map();
  const b = vfs.read(`strings/${basename(plugin, extname(plugin))}_english.${ext}`);
  if (b) {
    const count = b.readUInt32LE(0);
    const base = 8 + count * 8;
    for (let i = 0; i < count; i++) {
      const id = b.readUInt32LE(8 + i * 8);
      const at = base + b.readUInt32LE(12 + i * 8);
      map.set(id, ext === "strings" ? zstring(b.subarray(at)) : zstring(b.subarray(at + 4, at + 4 + b.readUInt32LE(at))));
    }
  }
  tables.set(key, map);
  return map;
}
/** Text of a string subrecord, from the plugin's string table when it is localized. */
const str = (r, s, ext = "strings") => (!s ? "" : r.localized ? (table(r.plugin, ext).get(s.data.readUInt32LE(0)) ?? "") : zstring(s.data)).trim();
const full = (r) => str(r, r?.subs.find((s) => s.type === "FULL"));

const chosen = inst.plugins.filter((p) => PLUGINS.test(p.pluginName));
const recs = new Map();
for (const p of chosen) {
  for (const r of readPlugin(p.path, p.pluginName, new Set(["DIAL", "INFO", "QUST", "SCEN"]))) {
    if (r.flags & 0x20) recs.delete(r.identity);
    else recs.set(r.identity, r);
  }
}
const world = records(inst, ["NPC_", "QUST", "LCTN"]);
const any = (id) => recs.get(id) ?? world.get(id);
const ref = (r, raw) => resolveFormIdentity(r.plugin.toLowerCase(), r.masters, raw);

/** A form a condition or alias points at: { id, type, edid, name }. */
function form(id) {
  const r = any(id);
  return r ? { id, type: r.type, edid: r.edid, name: full(r) } : { id };
}

const RUN = ["subject", "target", "reference", "combat", "linked", "alias", "packdata", "event"];
const OPS = ["==", "!=", ">", ">=", "<", "<="];
function condition(r, d) {
  const c = { fn: d.readUInt16LE(8), op: OPS[d[0] >> 5], value: d.readFloatLE(4), run: RUN[d.readUInt32LE(20)] };
  for (const [k, o] of [["p1", 12], ["p2", 16]]) {
    const raw = d.readUInt32LE(o);
    c[k] = raw > 0xff ? (form(ref(r, raw)).type ? form(ref(r, raw)) : raw) : raw;
  }
  if (c.run === "reference") c.ref = ref(r, d.readUInt32LE(24));
  return c;
}
const conditions = (r) => r.subs.filter((s) => s.type === "CTDA").map((s) => condition(r, s.data));
const isTrue = (c) => (c.op === "==" && c.value === 1) || (c.op === "!=" && c.value === 0) || (c.op === ">=" && c.value === 1) || (c.op === ">" && c.value === 0);
const GET_IS_ID = 72;
const GET_IS_ALIAS_REF = 566;
const GET_IN_CURRENT_LOC = 359;
/** Locations that are a whole world, not a place. */
const WORLDS = new Set(["Tamriel", "Skyrim"]);

function aliases(q) {
  const out = [];
  let cur = null;
  for (const s of q.subs) {
    if (s.type === "ALST" || s.type === "ALLS") out.push((cur = { id: s.data.readUInt32LE(0), loc: s.type === "ALLS", isId: [] }));
    else if (!cur) continue;
    else if (s.type === "ALID") cur.name = zstring(s.data);
    else if (s.type === "ALUA") cur.unique = form(ref(q, s.data.readUInt32LE(0)));
    else if (s.type === "ALFR") cur.forced = ref(q, s.data.readUInt32LE(0));
    else if (s.type === "CTDA") {
      const c = condition(q, s.data);
      if (c.fn === GET_IS_ID && c.p1?.type === "NPC_") cur.isId.push(c.p1);
    } else if (s.type === "ALED") cur = null;
  }
  return out;
}

const quests = new Map();
const topics = new Map();
const infos = [];
const scenes = [];
for (const r of recs.values()) {
  if (r.type === "QUST") quests.set(r.identity, { edid: r.edid, aliases: aliases(r), conds: conditions(r) });
  else if (r.type === "DIAL") {
    const q = r.subs.find((s) => s.type === "QNAM");
    topics.set(r.identity, { quest: q && ref(r, q.data.readUInt32LE(0)) });
  } else if (r.type === "INFO") {
    const an = r.subs.find((s) => s.type === "ANAM");
    infos.push({
      plugin: r.plugin,
      topic: r.parent,
      speaker: an && form(ref(r, an.data.readUInt32LE(0))),
      lines: r.subs.filter((s) => s.type === "NAM1").map((s) => str(r, s, "ilstrings")),
      conds: conditions(r),
    });
  } else if (r.type === "SCEN") {
    // Actors are the ALIDs before the first action; each action (between ANAM markers) has an
    // actor and, for dialogue, a topic. Inside actions PNAM is a package: the scene's quest is the last PNAM.
    const actors = [];
    const actions = [];
    let act = null;
    for (const s of r.subs) {
      if (s.type === "ANAM") {
        act = act ? null : {};
        if (act) actions.push(act);
      } else if (s.type === "ALID") {
        if (act) act.alias = s.data.readUInt32LE(0);
        else actors.push(s.data.readUInt32LE(0));
      } else if (act && s.type === "DATA" && s.data.length === 4) act.topic = ref(r, s.data.readUInt32LE(0));
    }
    const p = r.subs.filter((s) => s.type === "PNAM").at(-1);
    scenes.push({ edid: r.edid, plugin: r.plugin, quest: p && ref(r, p.data.readUInt32LE(0)), actors, actions: actions.filter((a) => a.topic) });
  }
}

// Forced references, and the references conditions run on: the actor placed in the world (ACHR) -> its NPC.
const forced = new Set([...quests.values()].flatMap((q) => q.aliases.map((a) => a.forced).filter(Boolean)));
for (const i of infos) for (const c of i.conds) if (c.ref) forced.add(c.ref);
const forcedPlugins = new Set([...forced].map((f) => f.split("|")[0]));
const placed = new Map();
for (const p of inst.plugins) {
  if (!forcedPlugins.has(p.pluginName.toLowerCase()) && !chosen.includes(p)) continue;
  for (const r of readPlugin(p.path, p.pluginName, new Set(["ACHR"]), new Set(["CELL", "WRLD"]))) {
    const n = r.subs.find((s) => s.type === "NAME");
    if (forced.has(r.identity) && n) placed.set(r.identity, form(ref(r, n.data.readUInt32LE(0))));
  }
}

// ---------------------------------------------------------------------------------------------
// Who is who

const guide = JSON.parse(readFileSync(GUIDE, "utf8"));
const roster = JSON.parse(readFileSync(ROSTER, "utf8"));
/** Followers of the Followers guide, by name: the people banter can be with. */
const rosterNames = new Map();
for (const c of roster.categories) for (const it of c.items) rosterNames.set(it.name.toLowerCase(), { ...it, pet: c.id === "pets" });
const whoById = new Map();
for (const [k, f] of Object.entries(FOLLOWERS)) for (const id of f.npc) whoById.set(id, k);
const expandedName = (k) => guide.categories.flatMap((c) => c.items).find((i) => i.id === k)?.name ?? k;

/** The roster follower an NPC is: { key, name } (key set for an expanded follower), or null. */
function follower(npc) {
  if (!npc) return null;
  if (whoById.has(npc.id)) return { key: whoById.get(npc.id), name: expandedName(whoById.get(npc.id)) };
  const hit = rosterNames.get((npc.name || "").toLowerCase());
  return hit ? { name: hit.name } : null;
}
/** The follower an alias a script fills is, by its name ("HD1Gore", "Inigo"), or null. */
function byAliasName(name = "") {
  const n = name.replace(/^(HD1|JR|018|HLIO|00)/i, "").replace(/[^a-z']/gi, "").toLowerCase();
  if (!n) return null;
  for (const [k] of Object.entries(FOLLOWERS)) if (k.split("-")[0] === n) return { key: k, name: expandedName(k) };
  for (const [full, it] of rosterNames) if (full === n || full.split(" ")[0] === n) return { name: it.name };
  return null;
}
/** The NPC an alias holds, or null. */
function aliasNpc(questId, aliasId) {
  const a = quests.get(questId)?.aliases.find((x) => x.id === aliasId && !x.loc);
  if (!a) return null;
  if (a.unique?.type === "NPC_") return a.unique;
  if (placed.get(a.forced)?.type === "NPC_") return placed.get(a.forced);
  if (a.isId.length === 1) return a.isId[0];
  return null;
}
/** The roster follower an alias is, by its NPC or else its name. Placeholder NPCs ("HLIOGorePlaceHolder") count by editor ID. */
function aliasFollower(questId, aliasId) {
  const npc = aliasNpc(questId, aliasId);
  if (npc) return follower(npc) ?? (npc.name ? null : byAliasName(npc.edid?.replace(/PlaceHolder$/i, "")));
  return byAliasName(quests.get(questId)?.aliases.find((x) => x.id === aliasId)?.name);
}

const topicSpeaker = new Map();
for (const s of scenes) {
  for (const a of s.actions) {
    const f = aliasFollower(s.quest, a.alias);
    if (f?.key) topicSpeaker.set(a.topic, f.key);
  }
}
const ownerOf = (plugin) => Object.entries(FOLLOWERS).find(([, f]) => f.mod?.test(plugin))?.[0];

/** The expanded followers who speak an INFO. */
function speakers(i) {
  const out = new Set();
  const add = (npc) => whoById.has(npc?.id) && out.add(whoById.get(npc.id));
  const quest = topics.get(i.topic)?.quest;
  if (i.speaker?.type === "NPC_") add(i.speaker);
  let named = !!i.speaker;
  for (const c of i.conds) {
    if (c.run !== "subject" || !isTrue(c)) continue;
    if (c.fn === GET_IS_ID && c.p1?.type === "NPC_") (named = true), add(c.p1);
    if (c.fn === GET_IS_ALIAS_REF) {
      const f = aliasFollower(quest, c.p1);
      if (f) (named = true), f.key && out.add(f.key);
    }
  }
  if (named) return out;
  for (const c of quests.get(quest)?.conds ?? []) {
    if (c.fn === GET_IS_ID && c.run === "subject" && isTrue(c) && c.p1?.type === "NPC_") (named = true), add(c.p1);
  }
  if (named) return out;
  if (topicSpeaker.has(i.topic)) return out.add(topicSpeaker.get(i.topic));
  const owner = ownerOf(i.plugin);
  if (owner) out.add(owner);
  return out;
}

/** Whether a line says a follower's name: its first word ("Mjoll" for Mjoll the Lioness), or a pet's whole name ("Bone Wolf", not "bone"). */
const flat = (t) => t.replace(/[\u2018\u2019]/g, "'").toLowerCase();
const says = (i, name) => {
  const word = flat(rosterNames.get(name.toLowerCase())?.pet ? name : name.split(" ")[0]);
  return i.lines.some((l) => new RegExp(`\\b${word}\\b`).test(flat(l)));
};

// ---------------------------------------------------------------------------------------------
// --pairs: every pair of the Followers guide's followers, from every plugin read

if (argv.includes("--pairs")) {
  const topicSpeakerName = new Map();
  for (const s of scenes) for (const a of s.actions) {
    const f = aliasFollower(s.quest, a.alias);
    if (f) topicSpeakerName.set(a.topic, f.name);
  }
  /** Who of the Followers guide speaks an INFO: its conditions, its quest's, its scene, or the mod it is in. */
  const speakerNames = (i) => {
    const out = new Set();
    const add = (npc) => {
      const f = follower(npc);
      if (f) out.add(f.name);
    };
    const quest = topics.get(i.topic)?.quest;
    if (i.speaker?.type === "NPC_") add(i.speaker);
    for (const c of i.conds) {
      if (c.run !== "subject" || !isTrue(c)) continue;
      if (c.fn === GET_IS_ID && c.p1?.type === "NPC_") add(c.p1);
      if (c.fn === GET_IS_ALIAS_REF) {
        const f = aliasFollower(quest, c.p1);
        if (f) out.add(f.name);
      }
    }
    if (out.size) return out;
    for (const c of quests.get(quest)?.conds ?? []) if (c.fn === GET_IS_ID && c.run === "subject" && isTrue(c) && c.p1?.type === "NPC_") add(c.p1);
    if (out.size) return out;
    if (topicSpeakerName.has(i.topic)) return out.add(topicSpeakerName.get(i.topic));
    const fde = i.plugin.match(/^FDE (\S+)/i);
    const owner = fde ? byAliasName(fde[1])?.name : ownerOf(i.plugin) && expandedName(ownerOf(i.plugin));
    if (owner) out.add(owner);
    return out;
  };
  const pairs = new Map();
  const pair = (a, b) => {
    const k = [a, b].sort().join(" + ");
    if (!pairs.has(k)) pairs.set(k, { scenes: 0, scenePlugins: new Set(), lines: new Map() });
    return pairs.get(k);
  };
  for (const s of scenes) {
    const people = new Map();
    for (const a of s.actors) {
      const f = aliasFollower(s.quest, a);
      if (f) people.set(f.name, f);
    }
    const names = [...people.keys()];
    for (let x = 0; x < names.length; x++)
      for (let y = x + 1; y < names.length; y++) {
        const p = pair(names[x], names[y]);
        p.scenes++;
        p.scenePlugins.add(s.plugin);
      }
  }
  for (const i of infos) {
    const n = i.lines.length || 1;
    const fde = i.plugin.match(/^FDE (\S+) (?:- )?(\S+)\.esp$/i);
    const found = [];
    if (fde) {
      const by = byAliasName(fde[1]);
      const about = byAliasName(fde[2]);
      if (by && about) found.push([by.name, about.name]);
    } else {
      for (const by of speakerNames(i)) {
        const seen = new Set();
        for (const c of i.conds) {
          const other = c.fn === GET_IS_ID && c.run === "target" && isTrue(c) ? follower(c.p1) : c.ref ? follower(placed.get(c.ref)) : null;
          if (other && other.name !== by && !seen.has(other.name) && says(i, other.name)) seen.add(other.name), found.push([by, other.name]);
        }
      }
    }
    for (const [by, about] of found) {
      const p = pair(by, about);
      const e = p.lines.get(`${by} > ${about}`) ?? { n: 0, plugins: new Set() };
      e.n += n;
      e.plugins.add(i.plugin);
      p.lines.set(`${by} > ${about}`, e);
    }
  }
  const rows = [...pairs.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  for (const [k, p] of rows) {
    const parts = [];
    if (p.scenes) parts.push(`${p.scenes} scenes [${[...p.scenePlugins].join(", ")}]`);
    for (const [dir, e] of p.lines) parts.push(`${dir}: ${e.n} lines [${[...e.plugins].join(", ")}]`);
    console.log(`${k}\n  ${parts.join("\n  ")}`);
  }
  process.exit(0);
}

// ---------------------------------------------------------------------------------------------
// Counting

const stats = {};
for (const k of Object.keys(FOLLOWERS)) stats[k] = { lines: 0, banter: new Map(), remarks: new Map(), quests: new Map(), places: new Map() };
const bump = (map, key, n = 1, extra) => {
  const e = map.get(key) ?? { n: 0, ...extra };
  e.n += n;
  map.set(key, e);
};

for (const i of infos) {
  const n = i.lines.length || 1;
  const quest = topics.get(i.topic)?.quest;
  const conds = [...i.conds, ...(quests.get(quest)?.conds ?? [])];
  // Follower Dialogue Expansion's "FDE Aela Inigo.esp": Aela's lines about Inigo.
  const fde = i.plugin.match(/^FDE (\S+) (?:- )?(\S+)\.esp$/i);
  if (fde) {
    const about = byAliasName(fde[2]);
    const by = byAliasName(fde[1]);
    if (about?.key && by) bump(stats[about.key].remarks, by.name, n, { dir: "about" });
    if (by?.key && about) bump(stats[by.key].remarks, about.name, n, { dir: "by" });
    continue;
  }
  for (const k of speakers(i)) {
    const s = stats[k];
    s.lines += i.lines.length;
    const seen = new Set();
    for (const c of conds) {
      for (const p of [c.p1, c.p2]) {
        if (p?.type === "QUST" && !quests.has(p.id) && p.name && !seen.has(p.id)) {
          seen.add(p.id);
          bump(s.quests, p.id, n, { name: p.name, edid: p.edid, line: questline(p.edid, p.id.split("|")[0]) });
        }
        if (p?.type === "LCTN" && c.fn === GET_IN_CURRENT_LOC && isTrue(c) && p.name && !WORLDS.has(p.name) && !seen.has(p.id)) {
          seen.add(p.id);
          bump(s.places, p.name, n);
        }
      }
      // Lines conditioned on another follower: who they talk to (GetIsID on the target), or one
      // placed in the world that a condition checks (nearby, following you...).
      const other = c.fn === GET_IS_ID && c.run === "target" && isTrue(c) ? follower(c.p1) : c.ref ? follower(placed.get(c.ref)) : null;
      if (other && other.key !== k && !seen.has(other.name) && says(i, other.name)) {
        seen.add(other.name);
        bump(s.remarks, other.name, n, { dir: "by" });
      }
    }
  }
}

for (const s of scenes) {
  const people = new Map();
  for (const a of s.actors) {
    const f = aliasFollower(s.quest, a);
    if (f) people.set(f.key ?? f.name, f);
  }
  if (people.size < 2) continue;
  for (const f of people.values()) {
    if (!f.key) continue;
    for (const g of people.values()) if (g !== f) bump(stats[f.key].banter, g.name, 1, { scenes: [] }), stats[f.key].banter.get(g.name).scenes.push(`${s.edid} [${s.plugin}]`);
  }
}

// ---------------------------------------------------------------------------------------------
// Output

const byCount = (map) => [...map.entries()].sort((a, b) => b[1].n - a[1].n);
const ORDER = [...QUESTLINES.map(([, l]) => l), "Side quests", "Other mods"];
const result = {};
for (const [k, s] of Object.entries(stats)) {
  const lines = new Map();
  for (const [, q] of byCount(s.quests)) {
    const l = lines.get(q.line) ?? { line: q.line, n: 0, quests: [] };
    l.n += q.n;
    l.quests.push({ name: q.name, n: q.n });
    lines.set(q.line, l);
  }
  result[k] = {
    lines: s.lines,
    banter: byCount(s.banter).map(([name, b]) => ({ name, scenes: b.n })),
    remarks: byCount(s.remarks).map(([name, r]) => ({ name, lines: r.n, dir: r.dir })),
    quests: [...lines.values()].sort((a, b) => ORDER.indexOf(a.line) - ORDER.indexOf(b.line)),
    places: byCount(s.places).slice(0, 12).map(([name, p]) => ({ name, lines: p.n })),
  };
}

for (const [k, r] of Object.entries(result)) {
  console.log(`\n${expandedName(k)}: ${r.lines} lines`);
  console.log(`  banter: ${r.banter.map((b) => `${b.name} (${b.scenes})`).join(", ") || "-"}`);
  console.log(`  remarks: ${r.remarks.map((b) => `${b.name} ${b.dir} (${b.lines})`).join(", ") || "-"}`);
  for (const l of r.quests) console.log(`  ${l.line}: ${l.n} lines, ${l.quests.length} quests${VERBOSE ? ": " + l.quests.map((q) => `${q.name} ${q.n}`).join(", ") : ""}`);
  console.log(`  places: ${r.places.map((p) => `${p.name} (${p.lines})`).join(", ") || "-"}`);
  if (VERBOSE) for (const [name, b] of stats[k].banter) console.log(`  scenes with ${name}: ${b.scenes.join(", ")}`);
}

if (!DRY) {
  for (const c of guide.categories) for (const it of c.items) if (result[it.id]) it.dialogue = result[it.id];
  writeFileSync(GUIDE, JSON.stringify(guide, null, 1) + "\n");
  console.log(`\nWrote the dialogue of ${Object.keys(result).length} followers to ${GUIDE}`);
}
