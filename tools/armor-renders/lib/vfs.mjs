/**
 * The game's view of the Data folder in a LoreRim (MO2) install: which file wins for a path.
 *
 * - Loose files beat archives. Among loose files, MO2's mod priority decides: overwrite/ first,
 *   then modlist.txt from the top (the top line wins), then Stock Game/Data.
 * - Among archives, later loads win: the base game's ini archives first, then each plugin's
 *   archives ("<plugin>.bsa", "<plugin> - Textures.bsa" ...) in load order.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { Bsa, normPath } from "./bsa.mjs";

const STOCK_ARCHIVES = [
  "Skyrim - Misc.bsa",
  "Skyrim - Shaders.bsa",
  "Skyrim - Interface.bsa",
  "Skyrim - Animations.bsa",
  "Skyrim - Meshes0.bsa",
  "Skyrim - Meshes1.bsa",
  "Skyrim - Sounds.bsa",
  "Skyrim - Voices_en0.bsa",
  "Skyrim - Textures0.bsa",
  "Skyrim - Textures1.bsa",
  "Skyrim - Textures2.bsa",
  "Skyrim - Textures3.bsa",
  "Skyrim - Textures4.bsa",
  "Skyrim - Textures5.bsa",
  "Skyrim - Textures6.bsa",
  "Skyrim - Textures7.bsa",
  "Skyrim - Textures8.bsa",
  "Skyrim - Patch.bsa",
];

export class Vfs {
  /** `install` is discoverInstall()'s result from the importer. */
  constructor(install) {
    const { installDir, enabledMods, plugins } = install;
    const stock = join(installDir, "Stock Game", "Data");
    // Highest priority first.
    this.looseRoots = [
      join(installDir, "overwrite"),
      ...enabledMods.map((m) => join(installDir, "mods", m)),
      stock,
    ].filter(existsSync);

    // Lowest priority first; opened on first use. The base game's archives are loaded by name, from
    // wherever MO2 puts them: LoreRim ships the vanilla textures (Skyrim - Textures0-8.bsa) in a mod
    // ("Cleaned Skyrim SE Textures"), not in Stock Game.
    const archives = STOCK_ARCHIVES.map((n) => this.looseRoots.map((root) => join(root, n)).find(existsSync)).filter(Boolean);
    const seen = new Set(archives.map((a) => a.toLowerCase()));
    // Every archive in the merged Data folder, by file name: the winning copy (highest-priority root).
    // A plugin's archives needn't sit beside the winning copy of the plugin: an xEdit output mod can
    // override "Armors of the Velothi Pt2.esl" while its BSAs stay in the original mod's folder.
    const bsas = new Map();
    for (const root of this.looseRoots) {
      for (const name of readdirSync(root)) {
        const lower = name.toLowerCase();
        if (lower.endsWith(".bsa") && !bsas.has(lower)) bsas.set(lower, join(root, name));
      }
    }
    for (const plugin of plugins) {
      const stem = basename(plugin.path, extname(plugin.path)).toLowerCase();
      for (const [lower, full] of bsas) {
        const base = lower.slice(0, -4);
        if (base !== stem && !base.startsWith(`${stem} - `)) continue;
        if (seen.has(full.toLowerCase())) continue;
        seen.add(full.toLowerCase());
        archives.push(full);
      }
    }
    this.archivePaths = archives;
    this.archives = null;
  }

  #openArchives() {
    if (this.archives) return this.archives;
    this.archives = [];
    for (const path of this.archivePaths) {
      try {
        this.archives.push(new Bsa(path));
      } catch (e) {
        console.warn(`  skipping archive ${path}: ${e.message}`);
      }
    }
    this.archives.reverse(); // highest priority first
    return this.archives;
  }

  /** Where `path` (relative to Data) comes from: { kind: 'loose'|'bsa', source } or null. */
  locate(path) {
    const rel = normPath(path);
    for (const root of this.looseRoots) {
      const full = join(root, rel);
      if (existsSync(full)) return { kind: "loose", source: full };
    }
    for (const bsa of this.#openArchives()) {
      if (bsa.has(rel)) return { kind: "bsa", source: bsa.path, bsa };
    }
    return null;
  }

  /** The winning bytes for `path`, or null. */
  read(path) {
    const hit = this.locate(path);
    if (!hit) return null;
    return hit.kind === "loose" ? readFileSync(hit.source) : hit.bsa.read(path);
  }
}
