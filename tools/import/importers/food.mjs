import { buildFood, FOOD_RECORD_TYPES } from "../lib/food.mjs";
import { collectRawRecords } from "../lib/raw-records.mjs";

/**
 * Food reads the whole load order with its own small reader: recipes and food items often sit in
 * plugins the main scan skips as having no perks, spells or races.
 */
export async function importFood(context) {
  const plugins = context.install.plugins;
  const scan = context.progress?.pluginScan?.("Scanning recipes and food", plugins.length);
  const records = collectRawRecords(plugins, FOOD_RECORD_TYPES, () => scan?.tick(""));
  scan?.finish("");
  const food = buildFood(records);
  return {
    files: [["food.json", food]],
    summary: { food: food.items.length },
  };
}
