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
 * `{ "id", "name", "npc": "<NPC_ editor ID>", "add"?: [ARMO editor IDs] }` stages a character as they
 * appear in game: their face (the FaceGen head the list ships for them), their default outfit on
 * their race and sex, and `add` (gear from their inventory, or chosen for them) on top. With
 * `"anim"` (a .hkx under Data, `"frame"`?), `"weapon"` (WEAP), `"arrow"` (AMMO) and `"view"`, they
 * are posed as in that animation, holding the weapon (see README.md, Followers). An NPC whose race
 * has its own skeleton (a dog, a mudcrab) is staged as a creature instead: see stageCreature.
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
const SHIELD_SLOT = 1 << 9; // body slot 39, the shield
// Body slots 30 (head) and 31 (hair): a helmet or hood on either hides the hair head parts in game
// (the Saints & Seducers knight helmets the Vigilants wear cover only 30).
const HAIR_SLOT = (1 << 0) | (1 << 1);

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
  const records = collectRawRecords(install.plugins, ["ARMO", "ARMA", "NPC_", "OTFT", "RACE", "WEAP", "AMMO", "PROJ", "TXST", "HDPT", ...ITEM_TYPES]);
  console.log(`Read ${records.size} ARMO/ARMA/item records in ${((Date.now() - t) / 1000).toFixed(1)}s`);
  const armoByEdid = new Map();
  const itemByEdid = new Map();
  const npcByEdid = new Map();
  const weapByEdid = new Map();
  const otftByEdid = new Map();
  for (const r of records.values()) {
    if (r.type === "OTFT" && r.edid) otftByEdid.set(r.edid.toLowerCase(), r);
    if (r.type === "NPC_" && r.edid) npcByEdid.set(r.edid.toLowerCase(), r);
    if ((r.type === "WEAP" || r.type === "AMMO") && r.edid) weapByEdid.set(r.edid.toLowerCase(), r);
    if (r.type === "ARMO" && r.edid) armoByEdid.set(r.edid.toLowerCase(), r);
    if (ITEM_TYPES.includes(r.type) && r.edid) itemByEdid.set(r.edid.toLowerCase(), r);
  }

  const vfs = new Vfs(install);
  const dataDir = join(opts.stage, "Data");
  const staged = new Map(); // path -> source
  // `from`: the file to read, when it is staged under another path (an alternate texture).
  const stageFile = (path, from = path) => {
    if (staged.has(path) && (staged.get(path) || from === path)) return staged.get(path);
    const hit = vfs.locate(from);
    if (!hit) {
      staged.set(path, null);
      return null;
    }
    const bytes = hit.kind === "loose" ? readFileSync(hit.source) : hit.bsa.read(from);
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
    if (set.npc) {
      const npc = stageNpc(set);
      if (npc?.creature) manifest.sets.push({ id: set.id, name: set.name, npc: true, creature: true, skeleton: npc.skeleton, anim: npc.anim, animSkeleton: npc.animSkeleton, animFrame: set.frame ?? null, textureSets: npc.textureSets, skinTolerance: set.skinTolerance ?? null, view: set.view ?? null, figures: [npc.nifs], coversHead: [false] });
      else if (npc) manifest.sets.push({ id: set.id, name: set.name, npc: true, head: npc.head, hideHair: npc.hideHair, skinTint: npc.skinTint, skinTextures: npc.skinTextures, skeleton: npc.skeleton, weapon: npc.weapon, weaponNode: npc.weaponNode, weaponLeft: npc.weaponLeft, shield: npc.shield, sheathed: npc.sheathed, arrow: npc.arrow, anim: npc.anim, animSkeleton: npc.animSkeleton, animFrame: set.frame ?? null, legs: npc.legs, legsFrame: set.legsFrame ?? null, spread: set.spread ?? 0, hairTint: set.hairTint ?? null, parts: npc.parts, plant: set.plant ?? null, upright: set.upright ?? null, light: set.light ?? null, shieldOffset: set.shieldOffset ?? null, reach: set.reach ?? null, skinTolerance: set.skinTolerance ?? null, tailDroop: set.tailDroop ?? 65, view: set.view ?? null, figures: [npc.nifs], coversHead: [false] });
      continue;
    }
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

  /**
   * A worn model and its textures; null if it isn't there. `alternates`: the texture paths of the
   * addon's alternate texture sets (MO2S/MO3S). A texture the nif names that isn't in the list is
   * read from the alternate of the same file name (Remi's backpack names textures\clothes\
   * leatherbackpack\, its texture set points to textures\clothes\hlioremi.esp\leatherbackpack\).
   */
  function stageModel(label, model, alternates = []) {
    const nif = stageFile(model);
    if (!nif) {
      console.log(`  ${label}: ${model} not found`);
      return null;
    }
    console.log(`  ${label} -> ${model}\n      from ${nif.source}`);
    const base = (x) => x.slice(x.lastIndexOf("\\") + 1);
    const swap = (tex) => alternates.find((a) => base(a) === base(tex) && a !== tex);
    const missing = nifTextures(nif.bytes).filter((tex) => !stageFile(tex) && !(swap(tex) && stageFile(tex, swap(tex))));
    if (missing.length) console.log(`      missing textures: ${missing.join(", ")}`);
    return nif.out;
  }

  /** Texture paths of an addon's alternate texture sets for one sex (MO2S male, MO3S female). */
  function alternateTextures(arma, female) {
    const data = sub(arma, female ? "MO3S" : "MO2S") ?? sub(arma, "MO2S");
    if (!data) return [];
    const paths = [];
    let at = 4;
    for (let i = 0, n = data.readUInt32LE(0); i < n && at < data.length; i++) {
      at += 4 + data.readUInt32LE(at); // the shape's name
      const txst = records.get(refIdentity(arma, data.readUInt32LE(at)));
      at += 8; // texture set, then the shape's index
      for (const t of txst?.subs ?? []) if (/^TX0\d$/.test(t.type)) paths.push(normPath(`textures\\${zstring(t.data)}`));
    }
    return paths;
  }

  /**
   * A character: FaceGen head, then each piece of the default outfit (and `add`) on their race and
   * sex, then the race's skin for any body part the outfit leaves bare.
   */
  function stageNpc(set) {
    const npc = npcByEdid.get(set.npc.toLowerCase());
    if (!npc) {
      console.log(`  ${set.npc}: no such NPC`);
      return null;
    }
    const get = (r, type) => (sub(r, type) ? records.get(refIdentity(r, sub(r, type).readUInt32LE(0))) : null);
    const female = ((sub(npc, "ACBS")?.readUInt32LE(0) ?? 0) & 1) === 1;
    const race = get(npc, "RNAM");
    const heavy = (sub(npc, "NAM7")?.readFloatLE(0) ?? 50) >= 50;
    // A worn model at the NPC's weight (_0 or _1): the other weight if only that one ships
    // (Derkeethus's tail, only malebigtailargonian_1.nif).
    const weighted = (path) => {
      const [want, other] = heavy ? ["_1.nif", "_0.nif"] : ["_0.nif", "_1.nif"];
      const w = path.replace(/_[01]\.nif$/, want);
      const o = path.replace(/_[01]\.nif$/, other);
      return w !== o && !vfs.locate(w) && vfs.locate(o) ? o : w;
    };
    // The race's skeleton for this sex (ANAM after MNAM or FNAM).
    let skeletonModel = null;
    let mode = null;
    for (const x of race?.subs ?? []) {
      if (x.type === "MNAM") mode = "male";
      else if (x.type === "FNAM") mode = "female";
      else if (x.type === "ANAM" && mode === (female ? "female" : "male")) {
        skeletonModel = normPath(`meshes\\${zstring(x.data)}`);
        break;
      }
    }
    // A creature (a dog, a mudcrab): a skeleton of its own, outside actors\character. A humanoid
    // skeleton kept elsewhere (Khajiit Diversity's races: meshes\khajiitdiversity\...\skeletonbeast_female.nif)
    // is still a person, with a head and weapons. Creatures' skeletons are named skeleton.nif too, but
    // live under meshes\actors\<creature>\.
    const humanoid = /\\skeleton(beast)?(_female)?\.nif$/.test(skeletonModel ?? "") && !skeletonModel.startsWith("meshes\\actors\\");
    const creature = Boolean(skeletonModel && !skeletonModel.startsWith("meshes\\actors\\character\\") && !humanoid);
    if (creature) return stageCreature(set, npc, race, female, skeletonModel);
    console.log(`  ${npc.edid} [${npc.plugin}]: ${female ? "female" : "male"} ${race?.edid}`);
    // The worn model for this race (or one it may borrow: the default race) and sex.
    const addonFor = (armo) => {
      const addons = subsOf(armo, "MODL").filter((d) => d.length === 4).map((d) => records.get(refIdentity(armo, d.readUInt32LE(0)))).filter(Boolean);
      const races = (a) => [
        ...(sub(a, "RNAM") ? [refIdentity(a, sub(a, "RNAM").readUInt32LE(0))] : []),
        ...subsOf(a, "MODL").filter((d) => d.length === 4).map((d) => refIdentity(a, d.readUInt32LE(0))),
      ];
      const model = (a) => sub(a, female ? "MOD3" : "MOD2") ?? sub(a, "MOD2");
      // Every addon for this race is drawn, as in game: the one found first, then any other whose body
      // slots it doesn't already cover (Elisif's gown has a second addon for its hands; with only the
      // first she had none, the gown's record having claimed the hands slot from the skin).
      const slotsOf = (a) => (sub(a, "BOD2") ?? sub(a, "BODT"))?.readUInt32LE(0) ?? 0;
      const fits = (a) => model(a) && (races(a).includes(race?.identity) || races(a).some((x) => HUMAN_RACES.has(x)));
      const first = addons.find((a) => races(a).includes(race?.identity) && model(a)) ?? addons.find(fits);
      const found = first ? [first] : [];
      let covered = first ? slotsOf(first) : 0;
      for (const a of addons) {
        if (found.includes(a) || !fits(a) || !slotsOf(a) || slotsOf(a) & covered) continue;
        found.push(a);
        covered |= slotsOf(a);
      }
      return found.map((arma) => ({ arma, model }));
    };
    const nifs = [];
    let shield = null;
    let slots = 0;
    // The slots the worn models cover (their addons' BOD2): the game hides the hair under a hood by these.
    let wornSlots = 0;
    const wear = (armo) => {
      const found = addonFor(armo);
      if (!found.length) console.log(`  ${armo.edid}: no worn model for this race`);
      found.forEach((f) => wearAddon(armo, f));
    };
    const wearAddon = (armo, found) => {
      const path = weighted(normPath(`meshes\\${zstring(found.model(found.arma))}`));
      const out = stageModel(`${armo.edid} [${armo.plugin}]`, path, alternateTextures(found.arma, female));
      if (out) {
        // A shield (slot 39) isn't skinned: the game hangs it on the SHIELD node, on the left forearm.
        if ((sub(armo, "BOD2")?.readUInt32LE(0) ?? 0) & SHIELD_SLOT) { shield = out; return; }
        // Othriel's greaves, gauntlets and pauldrons are one nif: load it once.
        if (!nifs.includes(out)) nifs.push(out);
        slots |= sub(armo, "BOD2")?.readUInt32LE(0) ?? 0;
        wornSlots |= (sub(found.arma, "BOD2") ?? sub(found.arma, "BODT"))?.readUInt32LE(0) ?? 0;
      }
    };
    // `outfit`: another of their outfits in place of the default (Othriel starts in robes, then wears her armor).
    const outfit = set.outfit ? otftByEdid.get(set.outfit.toLowerCase()) ?? console.log(`  ${set.outfit}: no such outfit`) : get(npc, "DOFT");
    const pieces = outfit ? subsOf(outfit, "INAM").flatMap((d) => Array.from({ length: d.length / 4 }, (_, i) => records.get(refIdentity(outfit, d.readUInt32LE(i * 4))))) : [];
    for (const extra of set.add ?? []) pieces.push(armoByEdid.get(extra.toLowerCase()) ?? console.log(`  ${extra}: no such armor`));
    // `drop`: outfit pieces left off (ARMO editor IDs): a helmet that hides the face, say.
    const drop = new Set((set.drop ?? []).map((d) => d.toLowerCase()));
    for (const armo of pieces) if (armo?.type === "ARMO" && !drop.has(armo.edid?.toLowerCase())) wear(armo);
    // Skin (the NPC's own, else the race's) for the body, hands and feet the outfit doesn't cover.
    const skin = get(npc, "WNAM") ?? (race && get(race, "WNAM"));
    // The race's skin textures (each skin addon's NAM0 male / NAM1 female texture set), by body part:
    // the game draws every skin-shaded shape with them, the bare hands in a gauntlet too. Argonian and
    // Khajiit bodies share the human meshes, which name the human textures.
    const skinTextures = {};
    if (skin) {
      for (const d of subsOf(skin, "MODL").filter((x) => x.length === 4)) {
        const arma = records.get(refIdentity(skin, d.readUInt32LE(0)));
        if (!arma) continue;
        // Slots from BOD2, or the older BODT (vanilla's naked addons), whose first word is the same mask.
        const covers = (sub(arma, "BOD2") ?? sub(arma, "BODT"))?.readUInt32LE(0) ?? 0;
        // The addon's race, and its additional races (MODL form IDs): the human hands are DefaultRace's,
        // with Imperial, Nord and the rest added.
        const races = [sub(arma, "RNAM"), ...subsOf(arma, "MODL").filter((x) => x.length === 4)]
          .filter(Boolean).map((d) => refIdentity(arma, d.readUInt32LE(0)));
        const txst = races.includes(race?.identity) && get(arma, female ? "NAM1" : "NAM0");
        if (txst) {
          const textures = Array(8).fill(null);
          for (const t of txst.subs ?? []) {
            const m = /^TX0(\d)$/.exec(t.type);
            if (m && stageFile(normPath(`textures\\${zstring(t.data)}`))) textures[+m[1]] = normPath(`textures\\${zstring(t.data)}`);
          }
          const part = covers & (1 << 3) ? "hands" : covers & (1 << 7) ? "feet" : covers & (1 << 2) ? "body" : null;
          if (part && textures[0]) skinTextures[part] = textures;
        }
        if (!covers || covers & slots || !races.includes(race?.identity)) continue;
        const m = sub(arma, female ? "MOD3" : "MOD2");
        if (!m) continue;
        const out = stageModel(`skin ${arma.edid}`, weighted(normPath(`meshes\\${zstring(m)}`)));
        if (out) nifs.push(out);
        slots |= covers;
      }
    }
    // Hair under a hood or helmet: a worn model on the Head or Hair slot (30, 31) hides the NPC's hair head parts
    // (HDPT type 3) and their extra parts (HNAM, a hairline). render.py drops the FaceGen shapes of
    // those names (Marith's hair stuck out of her hood, Brigid's out of her Vigilant helmet).
    const hideHair = [];
    if (wornSlots & HAIR_SLOT) {
      const add = (part, hair) => {
        if (!part || part.type !== "HDPT" || hideHair.includes(part.edid)) return;
        const kind = sub(part, "PNAM")?.readUInt32LE(0);
        if (!hair && kind !== 3) return;
        hideHair.push(part.edid);
        for (const d of subsOf(part, "HNAM").filter((x) => x.length === 4)) add(records.get(refIdentity(part, d.readUInt32LE(0))), true);
      };
      for (const d of subsOf(npc, "PNAM").filter((x) => x.length === 4)) add(records.get(refIdentity(npc, d.readUInt32LE(0))), false);
      if (hideHair.length) console.log(`  hair hidden under the headgear: ${hideHair.join(", ")}`);
    }
    // The head as the game shows it: FaceGen geometry baked by the creation kit, under the plugin that defines the NPC.
    const [plugin, hex] = npc.identity.split("|");
    const head = stageModel("face", normPath(`meshes\\actors\\character\\facegendata\\facegeom\\${plugin}\\${hex.padStart(8, "0").toUpperCase()}.nif`));
    stageFile(normPath(`textures\\actors\\character\\facegendata\\facetint\\${plugin}\\${hex.padStart(8, "0").toUpperCase()}.dds`));
    // Skin colour (QNAM, 0-1 RGB): the game tints the body's skin with it.
    const q = sub(npc, "QNAM");
    const skinTint = q ? [0, 4, 8].map((o) => q.readFloatLE(o)) : null;
    // For a pose: the race's skeleton for this sex (ANAM after MNAM or FNAM), and the weapon's model.
    const skeleton = set.anim && skeletonModel ? stageModel("skeleton", skeletonModel) : null;
    let weapon = null;
    let weaponNode = "WEAPON";
    if (set.weapon) {
      const w = weapByEdid.get(set.weapon.toLowerCase());
      if (!w || !sub(w, "MODL")) console.log(`  ${set.weapon}: ${w ? "no model" : "no such weapon"}`);
      // "weaponModel" shows another model for it (an earlier plugin's version, say).
      else weapon = stageModel(`${w.edid} [${w.plugin}]`, normPath(set.weaponModel ?? `meshes\\${zstring(sub(w, "MODL"))}`));
      // A drawn bow or crossbow (animation type 7 or 9) is held on the left hand's SHIELD node.
      if (w && [7, 9].includes(sub(w, "DNAM")?.[0])) weaponNode = "SHIELD";
    }
    // "weaponLeft": a second one-handed weapon, in the left hand (dual wielding: Frea's two axes). The
    // game hangs it on the SHIELD node, as it does a shield.
    let weaponLeft = null;
    if (set.weaponLeft) {
      const w = weapByEdid.get(set.weaponLeft.toLowerCase());
      if (!w || !sub(w, "MODL")) console.log(`  ${set.weaponLeft}: ${w ? "no model" : "no such weapon"}`);
      else weaponLeft = stageModel(`${w.edid} [${w.plugin}]`, normPath(`meshes\\${zstring(sub(w, "MODL"))}`));
    }
    // Weapons carried, not held (WEAP editor IDs): each on the node the game sheathes its kind on.
    const SHEATH = { 1: "WeaponSword", 2: "WeaponDagger", 3: "WeaponAxe", 4: "WeaponMace", 5: "WeaponBack", 6: "WeaponBack", 7: "WeaponBow", 9: "WeaponBow" };
    const sheathed = [];
    for (const id of set.sheathed ?? []) {
      const w = weapByEdid.get(id.toLowerCase());
      const node = w && SHEATH[sub(w, "DNAM")?.[0]];
      if (!w || !sub(w, "MODL") || !node) {
        console.log(`  ${id}: ${w ? "no model or no sheath for its kind" : "no such weapon"}`);
        continue;
      }
      const label = `${w.edid} [${w.plugin}] on ${node}`;
      const bare = normPath(`meshes\\${zstring(sub(w, "MODL"))}`);
      const model = stageModel(label, bare);
      if (model) sheathed.push({ model, node });
      // A weapon mod may ship `<model>Sheath.nif`: the scabbard alone, which the game (XP32's sheath
      // convention) draws round the weapon while it is sheathed. Both hang on the same node.
      const scabbard = bare.replace(/\.nif$/, "sheath.nif");
      const sheath = stageFile(scabbard) && stageModel(`${label}, its scabbard`, scabbard);
      if (sheath) sheathed.push({ model: sheath, node });
    }
    // An arrow (AMMO editor ID) on the WEAPON node, where a bow draw carries it. The nocked arrow is
    // the projectile's model (the AMMO's own model is the quiver).
    let arrow = null;
    if (set.arrow) {
      const a = weapByEdid.get(set.arrow.toLowerCase());
      const proj = a && sub(a, "DATA") && records.get(refIdentity(a, sub(a, "DATA").readUInt32LE(0)));
      if (!proj || !sub(proj, "MODL")) console.log(`  ${set.arrow}: ${a ? "no projectile model" : "no such ammo"}`);
      else arrow = stageModel(`${a.edid} [${a.plugin}] projectile`, normPath(`meshes\\${zstring(sub(proj, "MODL"))}`));
    }
    // For an animated pose: the game's animation file and the Havok skeleton it is keyed to (one per
    // sex, shared by the humanoid races).
    let anim = null;
    let animSkeleton = null;
    if (set.anim) {
      const a = stageFile(normPath(set.anim));
      const sk = stageFile(normPath(`meshes\\actors\\character\\character assets${female ? " female\\skeleton_female" : "\\skeleton"}.hkx`));
      console.log(`  animation -> ${set.anim}${a ? `\n      from ${a.source}` : " not found"}`);
      if (!sk) console.log("  Havok skeleton not found");
      anim = a?.out ?? null;
      animSkeleton = sk?.out ?? null;
    }
    // Body parts from other animations: [{ "anim", "frame"?, "root": bone }].
    const parts = (set.parts ?? []).map((p) => ({ ...p, anim: stageFile(normPath(p.anim))?.out ?? null })).filter((p) => p.anim);
    for (const p of set.parts ?? []) console.log(`  ${p.root} -> ${p.anim}`);
    // Legs from another animation (standing under a draw, say).
    const legs = set.legs ? stageFile(normPath(set.legs))?.out ?? null : null;
    if (set.legs) console.log(`  legs -> ${set.legs}${legs ? "" : " not found"}`);
    return { nifs, head, hideHair, skinTint, skinTextures, skeleton, weapon, weaponNode, weaponLeft, shield, sheathed, arrow, anim, animSkeleton, legs, parts };
  }

  /**
   * A creature (a pet dog, a mudcrab): no FaceGen head, just its body, the skin's worn models (the
   * NPC's own skin, else the race's: WNAM ARMO -> ARMA) and its outfit, on the race's skeleton, posed
   * from the Havok skeleton beside it (skeleton.hkx next to skeleton.nif, else the animation's own). An addon's
   * alternate texture sets (MO2S) are the creature's coat (Pets of Skyrim's rabbit and spider), so
   * they replace the nif's textures on the shapes they name (`textureSets`), not just missing ones.
   */
  function stageCreature(set, npc, race, female, skeletonModel) {
    const get = (r, type) => (sub(r, type) ? records.get(refIdentity(r, sub(r, type).readUInt32LE(0))) : null);
    console.log(`  ${npc.edid} [${npc.plugin}]: creature, ${race.edid}, skeleton ${skeletonModel}`);
    const skin = get(npc, "WNAM") ?? get(race, "WNAM");
    const armorRace = get(race, "RNAM"); // the race whose worn models it borrows
    const addons = (skin ? subsOf(skin, "MODL") : []).filter((d) => d.length === 4).map((d) => records.get(refIdentity(skin, d.readUInt32LE(0)))).filter(Boolean);
    const model = (a) => sub(a, female ? "MOD3" : "MOD2") ?? sub(a, "MOD2");
    const racesOf = (a) => [sub(a, "RNAM"), ...subsOf(a, "MODL").filter((x) => x.length === 4)].filter(Boolean).map((d) => refIdentity(a, d.readUInt32LE(0)));
    const ours = addons.filter((a) => model(a) && racesOf(a).some((r) => r === race.identity || r === armorRace?.identity));
    const nifs = [];
    const textureSets = {};
    const stageAddon = (label, arma) => {
      const sets = textureSetsOf(arma, female);
      const out = stageModel(`${label} ${arma.edid} [${arma.plugin}]`, normPath(`meshes\\${zstring(model(arma))}`), Object.values(sets).flat().filter(Boolean));
      if (!out) return;
      if (!nifs.includes(out)) nifs.push(out);
      for (const [shape, textures] of Object.entries(sets)) {
        textureSets[shape] = textures.map((t) => (t && stageFile(t) ? t : null));
        console.log(`      textures of ${shape}: ${textures.filter(Boolean).join(", ")}`);
      }
    };
    const slotsOf = (r) => (sub(r, "BOD2") ?? sub(r, "BODT"))?.readUInt32LE(0) ?? 0;
    // Worn over the body: the default outfit (the Elytra nymph pets' pet body), unless `"outfit": false`
    // (Arachnia's is a spit effect), and `add`. Each ARMO's addon for this race, with its coat textures.
    // As in game, the skin's addons are drawn only on the slots nothing worn covers.
    const outfit = set.outfit === false ? null : set.outfit ? otftByEdid.get(set.outfit.toLowerCase()) : get(npc, "DOFT");
    const worn = outfit ? subsOf(outfit, "INAM").flatMap((d) => Array.from({ length: d.length / 4 }, (_, i) => records.get(refIdentity(outfit, d.readUInt32LE(i * 4))))) : [];
    for (const extra of set.add ?? []) worn.push(armoByEdid.get(extra.toLowerCase()) ?? console.log(`  ${extra}: no such armor`));
    const wornAddons = [];
    let covered = 0;
    for (const armo of worn) {
      if (armo?.type !== "ARMO") continue;
      const armas = subsOf(armo, "MODL").filter((d) => d.length === 4).map((d) => records.get(refIdentity(armo, d.readUInt32LE(0)))).filter((a) => a && model(a));
      const arma = armas.find((a) => racesOf(a).some((r) => r === race.identity || r === armorRace?.identity)) ?? armas[0];
      if (!arma) {
        console.log(`  ${armo.edid}: no worn model`);
        continue;
      }
      wornAddons.push([armo.edid, arma]);
      covered |= slotsOf(armo);
    }
    for (const arma of ours.length ? ours : addons.filter(model)) {
      if (slotsOf(arma) & covered) console.log(`  skin ${arma.edid}: covered by the outfit`);
      else stageAddon(`skin ${skin.edid}`, arma);
    }
    for (const [label, arma] of wornAddons) stageAddon(label, arma);
    if (!nifs.length) console.log(`  ${npc.edid}: no body model (skin ${skin?.edid ?? "none"})`);
    const skeleton = set.anim ? stageModel("skeleton", skeletonModel) : null;
    let anim = null;
    let animSkeleton = null;
    if (set.anim) {
      const a = stageFile(normPath(set.anim));
      // The Havok skeleton beside the nif; a mod's own skeleton (Mihail's house cat, the shroom
      // beetles) has none, and plays the base creature's animations: then theirs, from the animation's
      // folder (meshes\actors\skeever\animations\ -> meshes\actors\skeever\character assets\skeleton.hkx).
      const beside = skeletonModel.replace(/\.nif$/, ".hkx");
      const fromAnim = normPath(set.anim).replace(/\\animations\\.*$/, "\\character assets\\skeleton.hkx");
      const hkx = normPath(set.animSkeleton ?? (vfs.locate(beside) ? beside : fromAnim));
      const sk = stageFile(hkx);
      console.log(`  animation -> ${set.anim}${a ? `\n      from ${a.source}` : " not found"}\n  Havok skeleton -> ${hkx}${sk ? "" : " not found"}`);
      anim = a?.out ?? null;
      animSkeleton = sk?.out ?? null;
    }
    return { creature: true, nifs, skeleton, anim, animSkeleton, textureSets };
  }

  /** An addon's alternate texture sets (MO2S male, MO3S female) by shape name: TX00-TX07 paths, null where unset. */
  function textureSetsOf(arma, female) {
    const data = sub(arma, female ? "MO3S" : "MO2S") ?? sub(arma, "MO2S");
    const out = {};
    if (!data) return out;
    let at = 4;
    for (let i = 0, n = data.readUInt32LE(0); i < n && at < data.length; i++) {
      const len = data.readUInt32LE(at);
      const shape = data.toString("latin1", at + 4, at + 4 + len).replace(/\0+$/, "");
      at += 4 + len;
      const txst = records.get(refIdentity(arma, data.readUInt32LE(at)));
      at += 8;
      const textures = Array(8).fill(null);
      for (const t of txst?.subs ?? []) {
        const m = /^TX0(\d)$/.exec(t.type);
        if (m) textures[+m[1]] = normPath(`textures\\${zstring(t.data)}`);
      }
      out[shape] = textures;
    }
    return out;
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
