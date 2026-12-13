import assert from "node:assert/strict";
import { buildFood, duration, effectText } from "./food.mjs";

// ---- effect text --------------------------------------------------------------------

assert.equal(duration(3600), "1 hour");
assert.equal(duration(7200), "2 hours");
assert.equal(duration(900), "15 minutes");
assert.equal(duration(30), "30 seconds");

assert.equal(effectText("Magicka increases by <mag> for <dur> seconds.", 60, 3600), "Magicka increases by 60 for 1 hour.");
assert.equal(effectText("Stamina recovers by <mag> per second for <dur> seconds.", 1.25, 1800), "Stamina recovers by 1.25 per second for 30 minutes.");
assert.equal(effectText("Health regenerates <mag>% faster for <dur> seconds.", 25, 0), "Health regenerates 25% faster.");
assert.equal(
  effectText("Cures all diseases in <Global=Min> to <Global=Max> days.", 0, 0, new Map([["Min", 1], ["Max", 3]])),
  "Cures all diseases in 1 to 3 days.",
);
assert.equal(effectText("[SURV=Restore <150> points of Hunger.]", 0, 0), "", "Survival Mode's own markup is not shown");

// ---- building dishes from records -----------------------------------------------------

const PLUGIN = "test.esp";
let nextId = 1;
const records = new Map();
const u32 = (...values) => {
  const b = Buffer.alloc(values.length * 4);
  values.forEach((v, i) => b.writeUInt32LE(v, i * 4));
  return b;
};
const str = (s) => Buffer.from(`${s}\0`, "utf8");
const float = (v) => {
  const b = Buffer.alloc(4);
  b.writeFloatLE(v, 0);
  return b;
};
function add(type, edid, subs = []) {
  const formId = nextId++;
  const record = {
    type,
    formId,
    identity: `${PLUGIN}|${formId.toString(16)}`,
    edid,
    flags: 0,
    plugin: PLUGIN,
    localized: false,
    masters: [],
    subs: [{ type: "EDID", data: str(edid) }, ...subs],
  };
  records.set(record.identity, record);
  return record;
}
const mgef = (edid, description, flags = 0) => add("MGEF", edid, [{ type: "DATA", data: u32(flags) }, { type: "DNAM", data: str(description) }]);
const efit = (magnitude, seconds) => Buffer.concat([float(magnitude), u32(0, seconds)]);
const effect = (m, magnitude, seconds) => [
  { type: "EFID", data: u32(m.formId) },
  { type: "EFIT", data: efit(magnitude, seconds) },
];
const food = (edid, name, effects, keywords = []) =>
  add("ALCH", edid, [
    { type: "FULL", data: str(name) },
    { type: "ENIT", data: u32(10, 0x3) },
    ...(keywords.length ? [{ type: "KWDA", data: u32(...keywords.map((k) => k.formId)) }] : []),
    ...effects.flat(),
  ]);
const ingredient = (edid, name) => add("INGR", edid, [{ type: "FULL", data: str(name) }]);
const recipe = (edid, out, bench, ingredients) =>
  add("COBJ", edid, [
    ...ingredients.map(([item, count]) => ({ type: "CNTO", data: u32(item.formId, count) })),
    { type: "CNAM", data: u32(out.formId) },
    { type: "BNAM", data: u32(bench.formId) },
  ]);

add("GLOB", "Survival_HungerRestoreMediumAmount", [{ type: "FLTV", data: float(40) }]);
const cookpot = add("KYWD", "CraftingCookpot");
const forge = add("KYWD", "CraftingSmithingForge");
const vegan = add("KYWD", "FoodVegan");
const nutrition = mgef("REQ_Food_RestoreAttributes", "Consumed out of combat, it restores <mag> Stamina.");
const hunger = mgef("Survival_FoodRestoreHungerMedium", "[SURV=Restore <75> points of Hunger.]");
const cold = mgef("Survival_FoodRestoreCold", "[SURV=Restore <mag> points of Cold.]");
const warmth = mgef("Survival_FoodFortifyWarmth", "", 0x8000);
const regen = mgef("REQ_Food_FortifyHealthRegeneration", "Health regenerates <mag>% faster for <dur> seconds.");
const hidden = mgef("Survival_ThirstRestoreEffect", "Thirst", 0x8000);

const tomato = ingredient("Tomato", "Tomato");
const fat = ingredient("TrollFat", "Troll Fat");
const soup = food("SoupTomato", "Tomato Soup", [
  effect(nutrition, 40, 0),
  effect(regen, 50, 1800),
  effect(hunger, 0, 0),
  effect(warmth, 10, 120),
  effect(cold, 25, 0),
  effect(hidden, 100, 0),
], [vegan]);
const hot = food("SoupTomatoHot", "Hot Tomato Soup", [
  effect(nutrition, 40, 0),
  effect(regen, 50, 1800),
  effect(warmth, 25, 480),
  effect(cold, 50, 0),
]);
recipe("CookSoup", soup, cookpot, [[tomato, 2]]);
recipe("HeatSoup", hot, cookpot, [[fat, 1], [soup, 1]]);
// A recipe at a forge is not cooking, even when it makes food.
const forged = food("ForgedSnack", "Forged Snack", [effect(nutrition, 5, 0)]);
recipe("ForgeSnack", forged, forge, [[tomato, 1]]);
// The same dish from two mods, with different ingredients: one entry, two recipes.
const leek = ingredient("Leek", "Leek");
const stewA = food("StewA", "Leek Stew", [effect(nutrition, 20, 0)]);
const stewB = food("StewB", "Leek Stew", [effect(nutrition, 20, 0)]);
recipe("CookStewA", stewA, cookpot, [[leek, 1]]);
recipe("CookStewB", stewB, cookpot, [[leek, 2]]);

const result = buildFood(records);
assert.deepEqual(result.hunger, { Medium: 40 });
assert.deepEqual(
  result.items.map((i) => i.name),
  ["Leek Stew", "Tomato Soup"],
  "the heated soup is part of the soup, and the forge recipe is not cooking",
);

const tomatoSoup = result.items.find((i) => i.name === "Tomato Soup");
assert.equal(tomatoSoup.hunger, 40, "hunger comes from the global for the effect's size");
assert.equal(tomatoSoup.stamina, 40);
assert.equal(tomatoSoup.cold, 25);
assert.deepEqual(tomatoSoup.warmth, { amount: 10, seconds: 120 });
assert.deepEqual(tomatoSoup.effects, ["Health regenerates 50% faster for 30 minutes."], "hidden effects are left out");
assert.deepEqual(tomatoSoup.keywords, ["FoodVegan"]);
assert.deepEqual(tomatoSoup.recipes, [{ ingredients: [{ name: "Tomato", count: 2 }], stations: ["Cooking pot"] }]);
assert.deepEqual(tomatoSoup.heated, { name: "Hot Tomato Soup", cold: 50, warmth: { amount: 25, seconds: 480 } });

const stew = result.items.find((i) => i.name === "Leek Stew");
assert.equal(stew.recipes.length, 2);

console.log("food: ok");
