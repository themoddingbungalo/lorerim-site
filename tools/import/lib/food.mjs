/**
 * Cooking: every food the player can make at a cooking station, read from the recipes (COBJ) and
 * the food items they create (ALCH), with each item's effects written out from its magic effects'
 * own description templates. Written to content/game/food.json.
 *
 * Survival Mode's numbers are not on the items themselves: hunger restored is a global per size of
 * Restore Hunger effect, and cold and warmth are the magnitudes of their effects.
 *
 * The output is plain facts (stations, keywords, numbers, effect text); how dishes are grouped on
 * the site is decided by the site (src/guides/game.js).
 */
import { refIdentity, zstring } from "./raw-records.mjs";

/** Crafting station keywords that cook, and how to name them. Recipes at other stations are not food. */
export const COOKING_STATIONS = {
  CraftingCookpot: "Cooking pot",
  CraftTypeCookpot: "Cooking pot",
  Camping_CampfireCookingShared: "Campfire",
  BYOHCraftingOven: "Oven",
  isCookingSpit: "Spit",
  ccVSVSSE004_K_CraftingButterChurn: "Butter churn",
};

export const FOOD_RECORD_TYPES = ["ALCH", "COBJ", "KYWD", "MGEF", "INGR", "MISC", "GLOB"];

const FOOD_FLAG = 0x2; // ALCH ENIT flags: food item
const HIDE_IN_UI = 0x8000; // MGEF DATA flags
const TROLL_FAT = /^TrollFat$/i;

const HUNGER = /^Survival_FoodRestoreHunger(VerySmall|Small|Medium|Large)$/;
const STAMINA = /^(REQ_Food_RestoreAttributes|REQ_Food_RestoreStamina)$/;
const COLD = /^Survival_FoodRestoreCold$/;
const WARMTH = /^Survival_FoodFortifyWarmth$/;
const ALCOHOL = /^REQ_Effect_Alcohol$/;
const INEBRIATION = /^REQ_Alcohol_DamageRegeneration$/;
/** Alcohol's magnitude per point of strength (Ale is 40, the strongest spirits 200). */
const ALCOHOL_PER_STRENGTH = 40;
/** Effects that only work with a trait: Traits_<Name>Pos1 and so on. */
const TRAIT_EFFECT = /^Traits_([A-Z][a-z]+)/;

const sub = (record, type) => record?.subs.find((s) => s.type === type)?.data;
const subs = (record, type) => record?.subs.filter((s) => s.type === type) ?? [];

/** A record's display name, or "" when it is a string table id we cannot resolve. */
export function recordName(record) {
  const data = sub(record, "FULL");
  if (!data) return "";
  if (record.localized && data.length === 4) return "";
  return zstring(data).trim();
}

/** "BeeHoneyComb" -> "Bee Honey Comb": a readable stand-in when a name cannot be read. */
const fromEdid = (edid) =>
  edid
    .replace(/^(REQ_|FZR_|cc[A-Z]+SSE\d+_)?(Food_|Ingredient_)?/, "")
    .replace(/([a-z])([A-Z0-9])/g, "$1 $2")
    .replace(/_/g, " ")
    .trim();

const round = (n) => Math.round(n * 100) / 100;

/** 3600 -> "1 hour", 900 -> "15 minutes", 30 -> "30 seconds". */
export function duration(seconds) {
  if (seconds >= 3600 && seconds % 3600 === 0) return `${seconds / 3600} hour${seconds === 3600 ? "" : "s"}`;
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60} minute${seconds === 60 ? "" : "s"}`;
  return `${seconds} second${seconds === 1 ? "" : "s"}`;
}

/**
 * An effect's description with its numbers filled in, as the game's item menu would show it.
 * `globals` resolves <Global=EDID> placeholders. Returns "" when there is nothing readable.
 */
export function effectText(template, magnitude, seconds, globals = new Map()) {
  if (!template || template.startsWith("[")) return "";
  let text = template
    .replace(/<Global=([^>]+)>/g, (_, edid) => (globals.has(edid) ? String(round(globals.get(edid))) : edid))
    .replace(/<mag>/g, String(round(magnitude)));
  text = seconds > 0 ? text.replace(/<dur> seconds?/g, duration(seconds)).replace(/<dur>/g, String(seconds)) : text.replace(/\s*for <dur> seconds?/g, "").replace(/<dur>/g, "");
  return text.replace(/\s+/g, " ").trim();
}

/** The effects on an ALCH: [{ mgef, magnitude, seconds }]. */
function effectsOf(item, get) {
  const out = [];
  let current = null;
  for (const s of item.subs) {
    if (s.type === "EFID") {
      current = { mgef: get(refIdentity(item, s.data.readUInt32LE(0))), magnitude: 0, seconds: 0 };
      out.push(current);
    } else if (s.type === "EFIT" && current) {
      current.magnitude = s.data.readFloatLE(0);
      current.seconds = s.data.readUInt32LE(8);
    }
  }
  return out.filter((e) => e.mgef);
}

const isFood = (record) => record?.type === "ALCH" && (sub(record, "ENIT")?.readUInt32LE(4) & FOOD_FLAG) !== 0;

/**
 * @param {Map<string, object>} records  identity -> record, from collectRawRecords(FOOD_RECORD_TYPES)
 * @returns {{ hunger: Record<string, number>, items: object[] }}
 */
export function buildFood(records) {
  const get = (identity) => records.get(identity);
  const byType = (type) => [...records.values()].filter((r) => r.type === type);
  const globals = new Map(
    byType("GLOB").map((g) => [g.edid, sub(g, "FLTV")?.readFloatLE(0) ?? 0]),
  );
  const hunger = {};
  for (const size of ["VerySmall", "Small", "Medium", "Large"]) {
    const value = globals.get(`Survival_HungerRestore${size}Amount`);
    if (value != null) hunger[size] = round(value);
  }

  const nameOf = (record) => recordName(record) || fromEdid(record.edid);
  const mgefText = (e) => {
    const data = sub(e.mgef, "DNAM");
    const template = data && !(e.mgef.localized && data.length === 4) ? zstring(data) : "";
    return effectText(template, e.magnitude, e.seconds, globals);
  };

  // Recipes, grouped by the food they make.
  const recipesByItem = new Map();
  for (const cobj of byType("COBJ")) {
    const out = sub(cobj, "CNAM");
    const bench = sub(cobj, "BNAM");
    if (!out || !bench) continue;
    const station = COOKING_STATIONS[get(refIdentity(cobj, bench.readUInt32LE(0)))?.edid];
    const item = get(refIdentity(cobj, out.readUInt32LE(0)));
    if (!station || !isFood(item)) continue;
    const ingredients = subs(cobj, "CNTO")
      .map((s) => ({ record: get(refIdentity(cobj, s.data.readUInt32LE(0))), count: s.data.readUInt32LE(4) }))
      .filter((i) => i.record);
    if (!ingredients.length) continue;
    if (!recipesByItem.has(item.identity)) recipesByItem.set(item.identity, { item, recipes: [] });
    recipesByItem.get(item.identity).recipes.push({ station, ingredients });
  }

  // A recipe that turns one food plus troll fat into another is that food, heated.
  const heatedFrom = new Map(); // base identity -> heated item
  for (const { item, recipes } of recipesByItem.values()) {
    for (const r of recipes) {
      const fat = r.ingredients.find((i) => TROLL_FAT.test(i.record.edid));
      const base = r.ingredients.filter((i) => isFood(i.record) && recipesByItem.has(i.record.identity));
      if (fat && base.length === 1 && r.ingredients.length === 2) heatedFrom.set(base[0].record.identity, item);
    }
  }
  const heatedItems = new Set([...heatedFrom.values()].map((i) => i.identity));

  /** The numbers and effect lines of one food item. */
  const describe = (item) => {
    const facts = { effects: [], traits: {} };
    for (const e of effectsOf(item, get)) {
      const edid = e.mgef.edid;
      const size = edid.match(HUNGER)?.[1];
      if (size) facts.hunger = hunger[size] ?? null;
      else if (STAMINA.test(edid)) facts.stamina = (facts.stamina ?? 0) + round(e.magnitude);
      else if (COLD.test(edid)) facts.cold = round(e.magnitude);
      else if (WARMTH.test(edid)) facts.warmth = { amount: round(e.magnitude), seconds: e.seconds };
      else if (INEBRIATION.test(edid)) facts.penalty = mgefText(e);
      else {
        const trait = edid.match(TRAIT_EFFECT)?.[1];
        if (ALCOHOL.test(edid)) facts.strength = Math.round(e.magnitude / ALCOHOL_PER_STRENGTH);
        const flags = sub(e.mgef, "DATA")?.readUInt32LE(0) ?? 0;
        if (flags & HIDE_IN_UI && !trait) continue;
        const text = mgefText(e);
        if (!text) continue;
        if (trait) (facts.traits[trait] ??= []).push(text);
        else if (!facts.effects.includes(text)) facts.effects.push(text);
      }
    }
    return facts;
  };

  const keywordsOf = (item) => {
    const data = sub(item, "KWDA");
    const out = [];
    if (data) for (let at = 0; at + 4 <= data.length; at += 4) out.push(get(refIdentity(item, data.readUInt32LE(at)))?.edid);
    return out.filter((k) => k && /^(Food|Alcohol)/.test(k));
  };

  const items = [];
  for (const { item, recipes } of recipesByItem.values()) {
    if (heatedItems.has(item.identity)) continue;
    // One entry per distinct ingredient list; the stations that cook it are listed together.
    const distinct = new Map();
    for (const r of recipes) {
      const list = r.ingredients.map((i) => ({ name: nameOf(i.record), count: i.count }));
      const key = list.map((i) => `${i.count}×${i.name}`).sort().join("|");
      if (!distinct.has(key)) distinct.set(key, { ingredients: list, stations: [] });
      if (!distinct.get(key).stations.includes(r.station)) distinct.get(key).stations.push(r.station);
    }
    const facts = describe(item);
    const entry = {
      id: item.edid,
      name: nameOf(item),
      keywords: keywordsOf(item),
      recipes: [...distinct.values()],
      ...pick(facts),
    };
    const hot = heatedFrom.get(item.identity);
    if (hot) {
      const h = describe(hot);
      entry.heated = {
        name: nameOf(hot),
        ...(h.cold != null ? { cold: h.cold } : {}),
        ...(h.warmth ? { warmth: h.warmth } : {}),
        // Only when heating changes more than the cold and warmth.
        ...(sameList(h.effects, facts.effects) ? {} : { effects: h.effects }),
      };
    }
    items.push(entry);
  }

  items.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return { hunger, items: mergeSameDishes(items) };
}

/**
 * Several mods add the same dish as separate items (same name, same effects, different
 * ingredients): show it once, with each ingredient list as an alternative recipe.
 */
function mergeSameDishes(items) {
  const facts = ({ id, recipes, heated, keywords, ...rest }) => JSON.stringify(rest);
  const out = [];
  for (const item of items) {
    const twin = out.find((o) => o.name === item.name && facts(o) === facts(item));
    if (!twin) {
      out.push(item);
      continue;
    }
    for (const r of item.recipes) {
      const key = (x) => x.ingredients.map((i) => `${i.count}×${i.name}`).sort().join("|");
      const same = twin.recipes.find((t) => key(t) === key(r));
      if (same) same.stations = [...new Set([...same.stations, ...r.stations])];
      else twin.recipes.push(r);
    }
    twin.heated ??= item.heated;
  }
  return out;
}

function pick(facts) {
  const out = {};
  for (const key of ["hunger", "stamina", "cold", "warmth", "strength"]) if (facts[key] != null) out[key] = facts[key];
  out.effects = facts.effects;
  if (facts.penalty) out.penalty = facts.penalty;
  const traits = Object.entries(facts.traits).map(([trait, effects]) => ({ trait, effects }));
  if (traits.length) out.traitEffects = traits;
  return out;
}

const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
