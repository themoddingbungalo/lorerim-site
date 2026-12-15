/**
 * What an NPC is in the installed list, as the game ends up with it: race, sex, class, default
 * outfit, the weapons and ammo they carry (with each weapon's model and kind), their FaceGen head,
 * and with --places the cells they are placed in. Built for the follower renders (render-follower
 * skill), useful for any NPC.
 *
 *   node tools/query/npc.mjs <editor ID or name, regex> [--places] [--install <LoreRim>]
 *
 * --places reads every plugin that has the NPC's plugin as a master for placed references (ACHR)
 * of them: a few seconds. A reference in a hidden cell ("Marker Storage", "Holding") means a quest
 * or script moves them into the world later.
 */
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { parseSubrecords, zstring } from "../import/lib/raw-records.mjs";
import { install, name, positional, records, ref, sub, subs } from "./lib.mjs";

const argv = process.argv.slice(2);
const [pattern] = positional(argv, ["--install"]);
if (!pattern) {
  console.error("usage: node tools/query/npc.mjs <editor ID or name, regex> [--places]");
  process.exit(1);
}
const inst = install(argv);
const all = records(inst, ["NPC_", "RACE", "CLAS", "OTFT", "ARMO", "WEAP", "AMMO", "PROJ", "LVLI"]);
const re = new RegExp(pattern, "i");
const npcs = [...all.values()].filter((r) => r.type === "NPC_" && (re.test(r.edid ?? "") || re.test(name(r))));
if (!npcs.length) {
  console.log(`No NPC matches ${pattern}`);
  process.exit(1);
}
if (npcs.length > 12) {
  console.log(`${npcs.length} NPCs match; showing 12. Narrow the pattern (an exact editor ID: ^ID$).`);
  npcs.length = 12;
}

// Weapon animation type (DNAM byte 0) -> kind, and where the game sheathes it.
const KIND = { 0: "hand to hand", 1: "one-handed sword", 2: "dagger", 3: "one-handed axe", 4: "mace", 5: "two-handed sword", 6: "two-handed axe", 7: "bow", 8: "staff", 9: "crossbow" };
const get = (r, type) => (sub(r, type) ? all.get(ref(r, sub(r, type))) : null);
const describe = (c) => (c ? [c.full, c.edid && `(${c.edid})`].filter(Boolean).join(" ") : "");
const label = (r) => `${r.edid}${name(r) ? ` "${name(r)}"` : ""} [${r.plugin}]`;

for (const npc of npcs) {
  const [plugin, hex] = npc.identity.split("|");
  const form = hex.padStart(8, "0").toUpperCase();
  const female = ((sub(npc, "ACBS")?.readUInt32LE(0) ?? 0) & 1) === 1;
  console.log(`\n${label(npc)}  form ${plugin}|${form}`);
  console.log(`  ${female ? "female" : "male"} ${get(npc, "RNAM")?.edid ?? "?"}, class ${get(npc, "CNAM")?.edid ?? "?"}`);
  // ACBS: flag 0x80 means the level follows the player's (the value is the multiplier x1000), within min and max (0: no max)
  const acbs = sub(npc, "ACBS");
  const lvl = acbs.readUInt16LE(8), min = acbs.readUInt16LE(10), max = acbs.readUInt16LE(12);
  const templated = acbs.readUInt16LE(20) & 1 && sub(npc, "TPLT") ? `, stats from template ${all.get(ref(npc, sub(npc, "TPLT")))?.edid ?? "?"}` : "";
  console.log(`  level ${acbs.readUInt32LE(0) & 0x80 ? `with the player x${lvl / 1000}, ${min} to ${max || "no max"}` : lvl}${templated}`);
  console.log(`  face: meshes\\actors\\character\\facegendata\\facegeom\\${plugin}\\${form}.nif`);

  const outfit = get(npc, "DOFT");
  if (outfit) {
    const pieces = subs(outfit, "INAM").flatMap((d) => Array.from({ length: d.length / 4 }, (_, i) => all.get(ref(outfit, d, i * 4))));
    console.log(`  outfit ${outfit.edid} [${outfit.plugin}]:`);
    for (const p of pieces) console.log(`    ${p ? `${p.type} ${label(p)}` : "(unresolved)"}`);
  } else console.log("  no default outfit");

  const carried = subs(npc, "CNTO").map((d) => [all.get(ref(npc, d)), d.readInt32LE(4)]).filter(([r]) => r && ["WEAP", "AMMO", "LVLI"].includes(r.type));
  if (carried.length) console.log("  carries:");
  for (const [r, n] of carried) {
    if (r.type === "WEAP") {
      const kind = KIND[sub(r, "DNAM")?.[0]] ?? "?";
      console.log(`    WEAP ${label(r)} x${n}: ${kind}, meshes\\${zstring(sub(r, "MODL") ?? Buffer.alloc(0))}`);
    } else if (r.type === "AMMO") {
      const proj = sub(r, "DATA") && all.get(ref(r, sub(r, "DATA")));
      console.log(`    AMMO ${label(r)} x${n}: nocked model meshes\\${proj && sub(proj, "MODL") ? zstring(sub(proj, "MODL")) : "?"}`);
    } else console.log(`    LVLI ${label(r)} x${n} (a levelled list)`);
  }

  if (argv.includes("--places")) places(plugin, parseInt(hex, 16));
}

/** Cells holding placed references (ACHR) of the NPC, from every plugin that can place it. */
function places(plugin, id) {
  const hits = [];
  for (const p of inst.plugins) {
    const buf = readFileSync(p.path);
    const masters = header(buf);
    const self = p.pluginName.toLowerCase();
    if (self !== plugin && !masters.includes(plugin)) continue;
    const names = new Map();
    const found = [];
    walk(buf, 24 + buf.readUInt32LE(4), buf.length, null, (type, flags, data, cell) => {
      const s = parseSubrecords(flags & 0x40000 ? inflateSync(data.subarray(4)) : data);
      if (type === "CELL") {
        const full = s.find((x) => x.type === "FULL");
        const edid = s.find((x) => x.type === "EDID");
        return { edid: edid ? zstring(edid.data) : "", full: full && full.data.length > 4 ? zstring(full.data) : "" };
      }
      const base = s.find((x) => x.type === "NAME")?.data.readUInt32LE(0);
      if (base === undefined) return;
      const owner = masters[base >>> 24] ?? self;
      if (owner === plugin && (base & 0xffffff) === id) found.push(cell);
    }, names);
    for (const cell of found) hits.push(`${p.pluginName}: ${describe(names.get(cell)) || `cell ${cell?.toString(16)} (defined in a master)`}`);
  }
  console.log("  placed in:");
  for (const h of hits.length ? hits : ["(no placed reference: spawned by a quest or script)"]) console.log(`    ${h}`);
}

function header(buf) {
  const size = buf.readUInt32LE(4);
  return parseSubrecords(buf.subarray(24, 24 + size)).filter((s) => s.type === "MAST").map((s) => zstring(s.data).toLowerCase());
}

/** Walk records, tracking the cell whose children group we're in; CELL and ACHR go to fn. */
function walk(buf, start, end, cell, fn, names) {
  let at = start;
  while (at < end) {
    const type = buf.toString("latin1", at, at + 4);
    const size = buf.readUInt32LE(at + 4);
    if (type === "GRUP") {
      const labelId = buf.readUInt32LE(at + 8);
      const kind = buf.readInt32LE(at + 12);
      walk(buf, at + 24, at + size, [6, 8, 9].includes(kind) ? labelId : cell, fn, names);
      at += size;
      continue;
    }
    if (type === "CELL" || type === "ACHR") {
      const out = fn(type, buf.readUInt32LE(at + 8), buf.subarray(at + 24, at + 24 + size), cell);
      if (type === "CELL") names.set(buf.readUInt32LE(at + 12), out);
    }
    at += 24 + size;
  }
}
