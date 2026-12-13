/**
 * Every unique armor in the installed list, grouped into sets and single pieces.
 *
 *   node tools/query/unique-armor.mjs [--json <out.json>] [--clothing] [--jewelry]
 *
 * A piece counts when it is named, playable and worn on the head, body, hands, feet or as a shield,
 * and either carries Requiem's artifact marker (REQ_Artifact_*, LegendaryBlacksmithing tempering,
 * DaedricArtifact) or has a fixed enchantment and is neither made at a forge nor dropped by a loot
 * list next to other items. Generated enchanted copies (REQ_Ench_*, Ench*) and templated armor are
 * left out. Requiem makes dragon priest masks clothing: artifact clothing is kept, other clothing
 * only with --clothing. Rings and amulets only with --jewelry.
 *
 * It is a rule, not a curated list: read the borderline groups it prints before using it.
 */
import { writeFileSync } from "node:fs";
import { armorType, install, keywords, name, opt, records, ref, slots, sub, text } from "./lib.mjs";

const argv = process.argv.slice(2);
const inst = install(argv);
const all = records(inst, ["ARMO", "KYWD", "COBJ", "LVLI", "ENCH"]);

// Made at a workbench (tempering benches don't count: they improve, not make).
const TEMPER = /ArmorTable|SharpeningWheel|Tempering/i;
const crafted = new Set();
for (const x of all.values()) {
  if (x.type !== "COBJ" || !sub(x, "CNAM")) continue;
  const bench = sub(x, "BNAM") ? all.get(ref(x, sub(x, "BNAM")))?.edid ?? "" : "";
  if (!TEMPER.test(bench)) crafted.add(ref(x, sub(x, "CNAM")));
}
// The loot lists each item is in.
const lists = new Map();
for (const x of all.values()) {
  if (x.type !== "LVLI") continue;
  const entries = x.subs.filter((s) => s.type === "LVLO").map((s) => ref(x, s.data, 4));
  for (const e of entries) (lists.get(e) ?? lists.set(e, []).get(e)).push(entries);
}

const WORN = /Head|Hair|Body|Hands|Feet|Shield|Circlet/;
const pieces = [];
for (const x of all.values()) {
  if (x.type !== "ARMO" || x.flags & 0x4 || sub(x, "TNAM")) continue;
  const n = name(x);
  const slot = slots(x);
  const kw = keywords(x, all);
  const type = armorType(kw);
  const jewelry = type === "Jewelry" || /^(Amulet|Ring)$/.test(slot);
  if (!n || /DO NOT USE|dummy/i.test(n) || /^(REQ_Ench_|Ench|REQ_NP_|DLC\dEnch)/.test(x.edid ?? "")) continue;
  if (jewelry ? !argv.includes("--jewelry") : !WORN.test(slot)) continue;
  const artifact = /^REQ_Artifact_/.test(x.edid ?? "") || kw.some((k) => /LegendaryBlacksmithing|DaedricArtifact/.test(k));
  if (!artifact) {
    if (!sub(x, "EITM") || crafted.has(x.identity)) continue;
    if ((lists.get(x.identity) ?? []).some((entries) => entries.some((e) => name(all.get(e)) !== n))) continue;
    if (!type) continue;
    if (type === "Clothing" && !argv.includes("--clothing")) continue;
  }
  const part = jewelry ? "Jewelry" : /Shield/.test(slot) ? "Shield" : /Body/.test(slot) ? "Body" : /Hands/.test(slot) ? "Hands" : /Feet/.test(slot) ? "Feet" : "Head";
  pieces.push({ name: n, edid: x.edid, plugin: x.plugin, formId: x.identity, type: type === "Clothing" ? "Clothing" : type, part, artifact, description: text(x, "DESC") });
}

// One entry per name (leveled copies share one), then sets by the name with the piece word taken out.
const byName = new Map();
for (const p of pieces) if (!byName.has(p.name)) byName.set(p.name, { ...p, copies: pieces.filter((q) => q.name === p.name).length });
const PIECE = /\s*\b(Armou?r|Cuirass|Mail|Boots|Gauntlets|Gloves|Bracers|Helmet|Helm|Hood|Cowl|Robes|Shield)\b\s*/gi;
const stem = (n) => n.replace(/^(Helm|Boots|Gauntlets|Cuirass|Shield|Gloves) of (the )?/i, "").replace(/ of the /, " ").replace(PIECE, " ").replace(/\s+/g, " ").replace(/'s$/, "").trim() || n;
const groups = new Map();
for (const p of byName.values()) (groups.get(stem(p.name)) ?? groups.set(stem(p.name), []).get(stem(p.name))).push(p);
const ORDER = ["Body", "Head", "Hands", "Feet", "Shield", "Jewelry"];
const sets = [...groups].filter(([, v]) => v.length > 1).map(([set, v]) => ({ set, pieces: v.sort((a, b) => ORDER.indexOf(a.part) - ORDER.indexOf(b.part)) })).sort((a, b) => a.set.localeCompare(b.set));
const singles = [...groups].filter(([, v]) => v.length === 1).map(([, v]) => v[0]).sort((a, b) => a.name.localeCompare(b.name));

const out = opt(argv, "--json");
if (out) writeFileSync(out, JSON.stringify({ install: inst.installDir, sets, singles }, null, 1));

console.log(`Sets (${sets.length})`);
for (const s of sets) console.log(`- ${s.set} [${[...new Set(s.pieces.map((p) => p.type))].join("/")}]: ${s.pieces.map((p) => p.name).join(", ")}`);
for (const part of ORDER) {
  const these = singles.filter((p) => p.part === part);
  if (these.length) console.log(`\n${part} (${these.length})\n${these.map((p) => `${p.name}${p.type === "Clothing" ? " (mask/clothing)" : ""}${p.artifact ? " *" : ""}${p.copies > 1 ? ` x${p.copies}` : ""}`).join("; ")}`);
}
console.log(`\n${byName.size} pieces. * = Requiem artifact; xN = leveled copies.${out ? ` Written to ${out}` : ""}`);
