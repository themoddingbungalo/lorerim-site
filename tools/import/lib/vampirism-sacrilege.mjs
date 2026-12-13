// Vampirism as LoreRim plays it: EnaiSiaion's "Sacrilege - Minimalistic Vampires of Skyrim" runs the
// player's vampire quest (PlayerVampireQuest), so its stages are the game's. Each hunger stage is
// worse than the last: less frost resistance, more fire weakness, a harsher sunlight penalty, and a
// blood power that feeds the hunger further. Vampires grow stronger with age (ranks) instead.
//
// Sacrilege names its records SQL_*, but other plugins rename some of them (Requiem and Big Tweaks
// turn the vanilla AbVampire0N spells into REQ_Vampire_*), so a record is found by its identity in
// Sacrilege's own plugin and read from the winning override.
import { collectRawRecords, readRawRecords, refIdentity, zstring } from "./raw-records.mjs";

export const SACRILEGE_PLUGIN_RE = /^Sacrilege - Minimalistic Vampires of Skyrim\.esp$/i;
const STAGES = [1, 2, 3, 4];

/** Spells that every stage has: what the curse gives and what it takes. */
const ALWAYS = [
  { edid: "SQL_Mortal_Spell_Special_ResistDisease_Ab", kind: "gain" },
  { edid: "SQL_Mortal_Spell_Good_UnnaturalMovement_Ab", kind: "gain" },
  { edid: "SQL_Mortal_Spell_Good_NightstalkersFootsteps_Ab", kind: "gain" },
  { edid: "SQL_Mortal_Spell_Good_ChampionOfTheNight_Ab", kind: "gain" },
  { edid: "SQL_Mortal_Spell_Good_HauntedLakes_Ab", kind: "gain" },
  { edid: "SQL_Mortal_Spell_Good_FierceHunger_Ab", kind: "gain" },
  { edid: "SQL_Mortal_Spell_Bad_MockeryOfLife_Ab", kind: "cost" },
  { edid: "SQL_Mortal_Spell_Bad_Forsaken_Ab", kind: "cost" },
];

const sub = (r, type) => r?.subs.find((s) => s.type === type)?.data;
const str = (r, type) => (r && !r.localized && sub(r, type) ? zstring(sub(r, type)).trim() : "");

/** A spell's effects: [{ mgef, magnitude, duration }], with the magic effect's winning record. */
function effectsOf(spell, winners) {
  const out = [];
  for (let i = 0; i < (spell?.subs.length ?? 0); i++) {
    if (spell.subs[i].type !== "EFID") continue;
    const efit = spell.subs[i + 1]?.type === "EFIT" ? spell.subs[i + 1].data : null;
    out.push({
      mgef: winners.get(refIdentity(spell, spell.subs[i].data.readUInt32LE(0))) ?? null,
      magnitude: efit ? Math.round(efit.readFloatLE(0) * 100) / 100 : 0,
      duration: efit ? efit.readUInt32LE(8) : 0,
    });
  }
  return out;
}

/**
 * Game text with its markers filled in: <mag> and <dur> from the effect, <Global=X> from global X,
 * and any other <word> (Sacrilege's highlight) without its brackets.
 */
export function fillText(text, { magnitude = 0, duration = 0, globals = new Map() } = {}) {
  const num = (n) => String(Math.round(n * 100) / 100);
  return String(text ?? "")
    .replace(/<mag>/gi, num(magnitude))
    .replace(/<dur>/gi, num(duration))
    .replace(/<Global=([^>]+)>/gi, (m, name) => (globals.has(name) ? num(globals.get(name)) : m))
    .replace(/<([^<>]+)>/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** A spell's own description, or else its first effect's, filled in. */
function spellText(spell, winners, globals) {
  const effects = effectsOf(spell, winners);
  const first = effects.find((e) => str(e.mgef, "DNAM")) ?? effects[0];
  const raw = str(spell, "DESC") || str(first?.mgef, "DNAM");
  return fillText(raw, { magnitude: first?.magnitude, duration: first?.duration, globals });
}

/** A spell's plain stat effects, in the site's effect shape (attributes, waterbreathing, disease immunity). */
function statEffects(spell, winners) {
  return effectsOf(spell, winners)
    .map(({ mgef, magnitude }) => {
      const id = mgef?.edid ?? "";
      const attr = id.match(/Fortify(Health|Stamina|Magicka)$/i);
      if (attr) return { type: "attribute", stat: attr[1].toLowerCase(), value: magnitude };
      if (/Waterbreathing/i.test(id)) return { type: "flag", stat: "waterbreathing" };
      if (/ResistDisease/i.test(id) && magnitude >= 1000) return { type: "flag", stat: "diseaseImmunity" };
      return null;
    })
    .filter(Boolean);
}

/** The magnitude of a spell's first effect whose magic effect's editor ID matches `re`. */
const magnitudeOf = (spell, winners, re) => effectsOf(spell, winners).find((e) => re.test(e.mgef?.edid ?? ""))?.magnitude ?? null;

/**
 * Sacrilege's vampirism from the winning records.
 * @param {Map<string, object>} winners  identity -> winning record (SPEL, MGEF, GLOB, QUST)
 * @param {Map<string, string>} ownIdentity  Sacrilege's editor ID -> identity, from its own plugin
 * @returns {{ source, stages, always, ranks } | null}  null when Sacrilege does not run the vampire quest
 */
export function sacrilegeVampirism(winners, ownIdentity) {
  const quest = [...winners.values()].find((r) => r.type === "QUST" && r.edid === "PlayerVampireQuest");
  if (!quest || !SACRILEGE_PLUGIN_RE.test(quest.plugin)) return null;

  const spell = (edid) => winners.get(ownIdentity.get(edid)) ?? null;
  const globals = new Map(
    [...winners.values()].filter((r) => r.type === "GLOB" && sub(r, "FLTV")).map((r) => [r.edid, sub(r, "FLTV").readFloatLE(0)]),
  );

  const stages = STAGES.map((n) => {
    // "You have not fed in a while and are <Hungry>. (… hours to next rank)"
    const marker = effectsOf(spell(`SQL_Stages_Spell_Stage${n}_Ab`), winners)[0]?.mgef;
    const line = str(marker, "DNAM").replace(/\s*\(.*$/, "");
    const name = line.match(/are <([^>]+)>/)?.[1] ?? `Stage ${n}`;
    const frost = magnitudeOf(spell(`SQL_Mortal_Spell_Good_ResistFrost_Ab_Stage${n}`), winners, /ResistFrost/i);
    const fire = magnitudeOf(spell(`SQL_Mortal_Spell_Bad_WeaknessToFire_Ab_Stage${n}`), winners, /WeaknessFire/i);
    const sun = spell(`SQL_Mortal_Spell_Bad_SunDamage_Ab_Stage${n}`);
    const sunPoints = magnitudeOf(sun, winners, /SunDamage_Ab_DamageHealth$/i);
    const power = spell(`SQL_Stages_Spell_Stage${n}_Power`);
    return {
      id: `stage-${n}`,
      stage: n,
      name,
      description: fillText(line),
      effects: [
        frost != null && { type: "derivedStat", stat: "frostResist", value: frost, isPercent: true },
        fire != null && { type: "derivedStat", stat: "fireResist", value: -fire, isPercent: true },
      ].filter(Boolean),
      sunlight: sun ? { points: sunPoints, text: spellText(sun, winners, globals) } : null,
      power: power ? { name: str(power, "FULL"), text: spellText(power, winners, globals) } : null,
    };
  });

  const always = ALWAYS.map(({ edid, kind }) => {
    const s = spell(edid);
    const effects = statEffects(s, winners);
    // Text that shows a global (<Global=…>) shows a value Sacrilege's scripts raise with rank.
    const scales = /<Global=SQL_Ranks_/i.test(str(s, "DESC") + str(effectsOf(s, winners)[0]?.mgef, "DNAM"));
    return s && { kind, name: str(s, "FULL"), text: spellText(s, winners, globals), ...(effects.length ? { effects } : {}), ...(scales ? { scalesWithRank: true } : {}) };
  }).filter((x) => x?.name);

  // "You are now a <Mistwalker> Vampire. Your vampiric powers are improved."
  const ranks = [];
  for (let n = 1; n <= 10; n++) {
    const s = spell(`SQL_Mortal_Spell_Age_Ab_Age${n}_Description`);
    if (!s) break;
    const line = str(effectsOf(s, winners)[0]?.mgef, "DNAM");
    const name = line.match(/a <([^>]+)> Vampire/)?.[1];
    if (name) ranks.push({ rank: n, name, text: fillText(line.replace(/^You are now a <[^>]+> Vampire\.\s*/, "")) });
  }

  return { source: quest.plugin, stages, always, ranks };
}

/** Read the load order and return Sacrilege's vampirism, or null without it. */
export function readSacrilegeVampirism(plugins) {
  const own = plugins.find((p) => SACRILEGE_PLUGIN_RE.test(p.pluginName));
  if (!own) return null;
  const { records } = readRawRecords(own.path, ["SPEL"], own.pluginName);
  const ownIdentity = new Map(records.map((r) => [r.edid, r.identity]));
  const winners = collectRawRecords(plugins, ["SPEL", "MGEF", "GLOB", "QUST"]);
  return sacrilegeVampirism(winners, ownIdentity);
}
