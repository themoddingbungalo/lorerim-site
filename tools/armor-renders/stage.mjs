/**
 * Stage the files Blender needs to render each armor set in sets.json: for every piece, the
 * male worn model the list's winning ARMO -> ARMA records point at, and every texture that model
 * names, copied out of the winning mod folder or archive into <stage>/Data. Writes
 * <stage>/manifest.json for render.py.
 *
 *   node tools/armor-renders/stage.mjs --install "<LoreRim>" [--sets <file>] [--stage <dir>] [--only id,id]
 *
 * --sets names another list (default sets.json). Its entries may be objects instead of armor:
 * `{ "id", "name", "item": "<MISC/ALCH/INGR editor ID>", "rotate"?, "view"? }` stages that item's
 * world model, rendered as is (see render.py for rotate and view).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { discoverInstall } from "../import/lib/lorerim-install.mjs";
import { collectRawRecords, refIdentity, zstring } from "../import/lib/raw-records.mjs";
import { normPath } from "./lib/bsa.mjs";
import { Vfs } from "./lib/vfs.mjs";

const here = dirname(fileURLToPath(import.meta.url));

function args() {
  const out = { stage: join(here, ".stage"), only: null, install: null, sets: join(here, "sets.json") };
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--install") out.install = argv[++i];
    else if (argv[i] === "--stage") out.stage = resolve(argv[++i]);
    else if (argv[i] === "--sets") out.sets = resolve(argv[++i]);
    else if (argv[i] === "--only") out.only = new Set(argv[++i].split(","));
  }
  if (!out.install) throw new Error("--install <LoreRim install> is required");
  return out;
}

const PARTS = ["Body", "Head", "Hands", "Feet"];
/** Record types an `item` entry may name: misc items (dolls), potions and food, ingredients. */
const ITEM_TYPES = ["MISC", "ALCH", "INGR"];
/** Biped slot 30, Head: taken by helmets that hide the face. */
const HEAD_SLOT = 0x1;

/** Races a worn model may be made for: the default and Nord. */
const HUMAN_RACES = new Set(["skyrim.esm|19", "skyrim.esm|13746"]);

const sub = (r, type) => r.subs.find((s) => s.type === type)?.data;
const subsOf = (r, type) => r.subs.filter((s) => s.type === type).map((s) => s.data);

/** The ARMA an armor uses on a human male: its race, or one of its additional races, is human. */
function humanAddon(armo, records) {
  const addons = subsOf(armo, "MODL")
    .filter((d) => d.length === 4)
    .map((d) => records.get(refIdentity(armo, d.readUInt32LE(0))))
    .filter(Boolean);
  const races = (arma) => [
    ...(sub(arma, "RNAM") ? [refIdentity(arma, sub(arma, "RNAM").readUInt32LE(0))] : []),
    ...subsOf(arma, "MODL").filter((d) => d.length === 4).map((d) => refIdentity(arma, d.readUInt32LE(0))),
  ];
  return addons.find((a) => races(a).some((r) => HUMAN_RACES.has(r)) && sub(a, "MOD2")) ?? null;
}

/** Texture paths named in a nif: length-prefixed strings that end in .dds. */
function nifTextures(nif) {
  const text = nif.toString("latin1");
  const found = new Set();
  const re = /\.dds/gi;
  let m;
  while ((m = re.exec(text))) {
    const end = m.index + 4;
    for (let start = end - 5; start >= 4 && start > end - 300; start--) {
      if (nif.readUInt32LE(start - 4) === end - start) {
        let path = normPath(text.slice(start, end));
        if (!path.startsWith("textures\\")) path = `textures\\${path}`;
        found.add(path);
        break;
      }
    }
  }
  return [...found];
}

function main() {
  const opts = args();
  const sets = JSON.parse(readFileSync(opts.sets, "utf8")).filter(
    (s) => !opts.only || opts.only.has(s.id),
  );
  const install = discoverInstall(opts.install);
  console.log(`Install: ${install.installDir} (profile ${install.profile}, ${install.plugins.length} plugins)`);

  let t = Date.now();
  const records = collectRawRecords(install.plugins, ["ARMO", "ARMA", ...ITEM_TYPES]);
  console.log(`Read ${records.size} ARMO/ARMA/item records in ${((Date.now() - t) / 1000).toFixed(1)}s`);
  const armoByEdid = new Map();
  const itemByEdid = new Map();
  for (const r of records.values()) {
    if (r.type === "ARMO" && r.edid) armoByEdid.set(r.edid.toLowerCase(), r);
    if (ITEM_TYPES.includes(r.type) && r.edid) itemByEdid.set(r.edid.toLowerCase(), r);
  }

  const vfs = new Vfs(install);
  const dataDir = join(opts.stage, "Data");
  const staged = new Map(); // path -> source
  const stageFile = (path) => {
    if (staged.has(path)) return staged.get(path);
    const hit = vfs.locate(path);
    if (!hit) {
      staged.set(path, null);
      return null;
    }
    const bytes = hit.kind === "loose" ? readFileSync(hit.source) : hit.bsa.read(path);
    const out = join(dataDir, path);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, bytes);
    const info = { out, source: hit.source, bytes };
    staged.set(path, info);
    return info;
  };

  const manifest = { dataDir, sets: [] };
  t = Date.now();
  for (const set of sets) {
    console.log(`\n${set.name}`);
    if (set.item) {
      const nifs = stageItem(set.item);
      manifest.sets.push({ id: set.id, name: set.name, static: true, rotate: set.rotate ?? null, view: set.view ?? null, same: set.same ?? null, figures: nifs.length ? [nifs] : [] });
      continue;
    }
    // A set is one figure, or several shown side by side (`figures`, e.g. the light and heavy versions).
    const figures = (set.figures ?? [set]).map((figure) => stageFigure(figure)).filter((f) => f.nifs.length);
    manifest.sets.push({
      id: set.id,
      name: set.name,
      figures: figures.map((f) => f.nifs),
      // A piece in the Head slot (full helmets, masks) replaces the head in game: no mannequin head.
      coversHead: figures.map((f) => f.coversHead),
    });
  }

  /** An item's world model (MODL) and its textures. */
  function stageItem(edid) {
    const misc = itemByEdid.get(edid.toLowerCase());
    if (!misc || !sub(misc, "MODL")) {
      console.log(`  ${edid}: ${misc ? "no model" : "no such item"}`);
      return [];
    }
    const model = normPath(`meshes\\${zstring(sub(misc, "MODL"))}`);
    const nif = stageFile(model);
    if (!nif) {
      console.log(`  ${edid}: ${model} not found`);
      return [];
    }
    console.log(`  ${edid} [${misc.plugin}] -> ${model}\n      from ${nif.source}`);
    const missing = nifTextures(nif.bytes).filter((tex) => !stageFile(tex));
    if (missing.length) console.log(`      missing textures: ${missing.join(", ")}`);
    return [nif.out];
  }

  function stageFigure(figure) {
    const nifs = [];
    let coversHead = false;
    // Requiem's names: REQ_<Heavy|Light>_<Material>_<Body|Head|Hands|Feet>. `pieces` lists EDIDs instead.
    const pieces = figure.pieces ?? PARTS.map((part) => `${figure.armor}_${part}`);
    for (const edid of pieces) {
      const armo = armoByEdid.get(edid.toLowerCase());
      if (!armo) {
        console.log(`  ${edid}: no such armor`);
        continue;
      }
      const arma = humanAddon(armo, records);
      if (!arma) {
        console.log(`  ${edid}: no human worn model`);
        continue;
      }
      // Prefer the heavier (_1) of a weight pair.
      const model = normPath(`meshes\\${zstring(sub(arma, "MOD2"))}`).replace(/_0\.nif$/, "_1.nif");
      const nif = stageFile(model);
      if (!nif) {
        console.log(`  ${edid}: ${model} not found`);
        continue;
      }
      console.log(`  ${edid} [${armo.plugin}] -> ${model}\n      from ${nif.source}`);
      const missing = [];
      for (const tex of nifTextures(nif.bytes)) if (!stageFile(tex)) missing.push(tex);
      if (missing.length) console.log(`      missing textures: ${missing.join(", ")}`);
      if ((sub(armo, "BOD2")?.readUInt32LE(0) ?? 0) & HEAD_SLOT) coversHead = true;
      nifs.push(nif.out);
    }
    return { nifs, coversHead };
  }

  // The mannequin's head and neck, for armor that shows its wearer (render.py).
  manifest.head = stageFile("meshes\\actors\\character\\character assets\\malehead.nif")?.out ?? null;

  mkdirSync(opts.stage, { recursive: true });
  writeFileSync(join(opts.stage, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`\nStaged ${[...staged.values()].filter(Boolean).length} files in ${((Date.now() - t) / 1000).toFixed(1)}s -> ${opts.stage}`);
}

main();
