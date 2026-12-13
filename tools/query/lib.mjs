/**
 * Shared helpers for the query tools: find the LoreRim install, read records across the load order,
 * and read the small things every query needs (names, keywords, slots).
 */
import { existsSync } from "node:fs";
import { discoverInstall } from "../import/lib/lorerim-install.mjs";
import { collectRawRecords, refIdentity, zstring } from "../import/lib/raw-records.mjs";

/** `--name value` from argv, or null. */
export function opt(argv, name) {
  const i = argv.indexOf(name);
  return i === -1 ? null : argv[i + 1];
}

/** argv without `--name value` pairs and bare `--flags`. */
export function positional(argv, withValue = []) {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    if (withValue.includes(argv[i])) i++;
    else if (!argv[i].startsWith("--")) out.push(argv[i]);
  }
  return out;
}

/** The install: --install, else $LORERIM_INSTALL, else the usual place on this machine. */
export function install(argv) {
  const path = opt(argv, "--install") ?? process.env.LORERIM_INSTALL ?? "C:/modding/modlists/LoreRim";
  if (!existsSync(path)) throw new Error(`No LoreRim install at ${path}: pass --install <folder with ModOrganizer.exe>`);
  return discoverInstall(path);
}

/** Every record of the given types, as the game ends up with them (last plugin wins). */
export const records = (inst, types) => collectRawRecords(inst.plugins, types);

export const sub = (x, t) => x?.subs.find((s) => s.type === t)?.data;
export const subs = (x, t) => x?.subs.filter((s) => s.type === t).map((s) => s.data) ?? [];
export const ref = (x, data, offset = 0) => refIdentity(x, data.readUInt32LE(offset));

/** Display name, or "" when the plugin stores names in string tables. */
export const name = (x) => (x && !x.localized ? zstring(sub(x, "FULL") ?? Buffer.alloc(0)).trim() : "");
export const text = (x, t) => (x && !x.localized ? zstring(sub(x, t) ?? Buffer.alloc(0)).trim() : "");

/** Editor IDs of a record's keywords (KWDA); needs KYWD in the records read. */
export function keywords(x, all) {
  const d = sub(x, "KWDA");
  const out = [];
  if (d) for (let o = 0; o + 4 <= d.length; o += 4) out.push(all.get(ref(x, d, o))?.edid ?? "?");
  return out;
}

const SLOT_NAMES = { 0x1: "Head", 0x2: "Hair", 0x4: "Body", 0x8: "Hands", 0x10: "Forearms", 0x20: "Amulet", 0x40: "Ring", 0x80: "Feet", 0x100: "Calves", 0x200: "Shield", 0x1000: "Circlet" };
/** An armor's biped slots (BOD2), as "Head+Hair". */
export function slots(x) {
  const d = sub(x, "BOD2");
  const bits = d ? d.readUInt32LE(0) : 0;
  return Object.entries(SLOT_NAMES).filter(([b]) => bits & b).map(([, n]) => n).join("+");
}

/** Heavy / Light / Clothing / Shield / Jewelry from an armor's keywords. */
export function armorType(kw) {
  if (kw.includes("ArmorHeavy")) return "Heavy";
  if (kw.includes("ArmorLight")) return "Light";
  if (kw.includes("ArmorShield")) return "Shield";
  if (kw.includes("ArmorJewelry")) return "Jewelry";
  if (kw.includes("ArmorClothing")) return "Clothing";
  return "";
}
