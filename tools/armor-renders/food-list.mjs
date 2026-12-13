/**
 * Write foods.json, the render list for the Food guide, from the imported content/game/food.json:
 * one entry per dish, named by its editor ID, its picture id the card's id (slugify of the name).
 *
 *   node tools/armor-renders/food-list.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { slugify } from "../../src/lib/slug.js";

const here = dirname(fileURLToPath(import.meta.url));
const food = JSON.parse(readFileSync(join(here, "../../content/game/food.json"), "utf8"));
// Seen from the front left and well above, as dishes sit on a table.
const view = [-0.45, 1, 0.75];
// Dishes whose models are different files but render the same (patcher copies of one mesh, a tint
// you can't see at card size): they use the named dish's picture. Identical files are found by the
// render itself; these were found by comparing the pictures.
const SAME = {
  "bestial-stew": "ash-hopper-stew",
  "crab-chowder": "ash-hopper-stew",
  "apple-cabbage-stew": "boiled-cabbage-soup",
  "vvardvark-roast": "roasted-rabbit-haunch",
};
const lines = food.items.map((d) => {
  const id = slugify(d.name);
  return "  " + JSON.stringify({ id, name: d.name, item: d.id, view, ...(SAME[id] && { same: SAME[id] }) });
});
writeFileSync(join(here, "foods.json"), `[\n${lines.join(",\n")}\n]\n`);
console.log(`foods.json: ${lines.length} dishes`);
