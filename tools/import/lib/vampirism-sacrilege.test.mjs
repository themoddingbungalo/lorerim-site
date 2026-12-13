import assert from "node:assert/strict";
import { fillText, sacrilegeVampirism } from "./vampirism-sacrilege.mjs";

// fillText: markers, globals, highlights.
assert.equal(fillText("Flee for <dur> seconds, <mag> points.", { magnitude: 200, duration: 10 }), "Flee for 10 seconds, 200 points.");
assert.equal(fillText("Weakens blessings by <Global=G>%.", { globals: new Map([["G", 75]]) }), "Weakens blessings by 75%.");
assert.equal(fillText("You are <Sated>."), "You are Sated.");
assert.equal(fillText("Kept: <Global=Missing>"), "Kept: Global=Missing");

// A tiny load order: Sacrilege's own records (plugin "sac.esp", no masters, so identities "sac.esp|<id>").
const SAC = "Sacrilege - Minimalistic Vampires of Skyrim.esp";
const own = SAC.toLowerCase();
const zs = (s) => Buffer.from(`${s}\0`, "latin1");
const u32 = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
const efit = (mag, dur = 0) => {
  const b = Buffer.alloc(12);
  b.writeFloatLE(mag, 0);
  b.writeUInt32LE(dur, 8);
  return b;
};
let next = 0x800;
const winners = new Map();
const ownIdentity = new Map();
const add = (type, edid, subs, { plugin = SAC, ownEdid = edid } = {}) => {
  const id = next++;
  const identity = `${own}|${id.toString(16)}`;
  // An override in another plugin names Sacrilege as its first master, so its references resolve there.
  winners.set(identity, { type, edid, identity, plugin, masters: plugin === SAC ? [] : [own], subs: subs.map(([t, data]) => ({ type: t, data })) });
  ownIdentity.set(ownEdid, identity);
  return id;
};
const mgef = (edid, dnam = "") => add("MGEF", edid, dnam ? [["DNAM", zs(dnam)]] : []);
const spell = (edid, effects, extra = [], opts) =>
  add("SPEL", edid, [...extra, ...effects.flatMap(([m, mag, dur]) => [["EFID", u32(m)], ["EFIT", efit(mag, dur)]])], opts);

assert.equal(sacrilegeVampirism(winners, ownIdentity), null, "no vampire quest: not Sacrilege");

add("QUST", "PlayerVampireQuest", []);
add("GLOB", "SQL_Ranks_Global_Negative_025", [["FLTV", (() => { const b = Buffer.alloc(4); b.writeFloatLE(75); return b; })()]]);
const marker = mgef("SQL_Ranks_Effect_Stage2_Ab", "You have not fed in a while and are <Hungry>. (<Global=X>/<Global=Y> hours to next rank)");
spell("SQL_Stages_Spell_Stage2_Ab", [[marker, 0, 0]]);
// Renamed by another plugin: still found through Sacrilege's identity.
spell("REQ_Vampire_Weakness_Stage2", [[mgef("AbWeaknessFireConstant"), 100]], [["FULL", zs("Weakness to Fire")]], { plugin: "Big Tweaks.esp", ownEdid: "SQL_Mortal_Spell_Bad_WeaknessToFire_Ab_Stage2" });
spell("SQL_Mortal_Spell_Good_ResistFrost_Ab_Stage2", [[mgef("AbResistFrost"), 40]]);
spell("SQL_Mortal_Spell_Bad_SunDamage_Ab_Stage2", [[mgef("SQL_Mortal_Effect_SunDamage_Ab_DamageHealth"), 50]], [["DESC", zs("Reduced by <50> points.")]]);
spell("SQL_Stages_Spell_Stage2_Power", [[mgef("Shroud", "Protected for <dur> seconds."), 0, 30]], [["FULL", zs("Vampire's Shroud")]]);
spell("SQL_Mortal_Spell_Bad_Forsaken_Ab", [[mgef("Forsaken", "Weakens blessings by <Global=SQL_Ranks_Global_Negative_025>%."), 0]], [["FULL", zs("Forsaken")]]);
spell("SQL_Mortal_Spell_Special_ResistDisease_Ab", [[mgef("REQ_Ability_FortifyHealth"), 100], [mgef("AbWaterbreathing"), 0]], [["FULL", zs("Vampirism")], ["DESC", zs("Immune.")]]);
spell("SQL_Mortal_Spell_Age_Ab_Age1_Description", [[mgef("Age1", "You are now a <Blooded> Vampire. Your vampiric powers are slightly improved."), 0]]);

const v = sacrilegeVampirism(winners, ownIdentity);
assert.equal(v.source, SAC);
const s2 = v.stages[1];
assert.equal(s2.name, "Hungry");
assert.equal(s2.description, "You have not fed in a while and are Hungry.");
assert.deepEqual(s2.effects, [
  { type: "derivedStat", stat: "frostResist", value: 40, isPercent: true },
  { type: "derivedStat", stat: "fireResist", value: -100, isPercent: true },
]);
assert.deepEqual(s2.sunlight, { points: 50, text: "Reduced by 50 points." });
assert.deepEqual(s2.power, { name: "Vampire's Shroud", text: "Protected for 30 seconds." });
assert.equal(v.stages[0].name, "Stage 1", "a stage with no records keeps a plain name");
assert.deepEqual(
  v.always.map((a) => [a.kind, a.name]),
  [["gain", "Vampirism"], ["cost", "Forsaken"]],
);
assert.deepEqual(v.always[0].effects, [{ type: "attribute", stat: "health", value: 100 }, { type: "flag", stat: "waterbreathing" }]);
assert.equal(v.always[1].text, "Weakens blessings by 75%.");
assert.equal(v.always[1].scalesWithRank, true);
assert.deepEqual(v.ranks, [{ rank: 1, name: "Blooded", text: "Your vampiric powers are slightly improved." }]);

// Another plugin's vampire quest: not Sacrilege's stages.
for (const r of winners.values()) if (r.type === "QUST") r.plugin = "Requiem.esp";
assert.equal(sacrilegeVampirism(winners, ownIdentity), null);

console.log("vampirism-sacrilege: ok");
