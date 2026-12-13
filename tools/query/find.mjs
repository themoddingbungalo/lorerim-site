/**
 * Find records in the installed list by editor ID, display name or keyword (regular expressions,
 * case-insensitive; a record matching any of them is listed).
 *
 *   node tools/query/find.mjs [--type ARMO] [--kw] [--json] [--all] <pattern> [<pattern> ...]
 *
 *   --type T   record type (default ARMO). Several: --type ARMO,WEAP
 *   --kw       also match, and print, keywords (KYWD editor IDs)
 *   --all      include non-playable armor and enchanted copies (REQ_Ench_*, Ench*)
 *   --json     one JSON object per line instead of a table
 *   --install  LoreRim install (default $LORERIM_INSTALL or C:/modding/modlists/LoreRim)
 */
import { armorType, install, keywords, name, opt, positional, records, slots, sub } from "./lib.mjs";

const argv = process.argv.slice(2);
const types = (opt(argv, "--type") ?? "ARMO").toUpperCase().split(",");
const withKw = argv.includes("--kw");
const patterns = positional(argv, ["--type", "--install"]).map((p) => new RegExp(p, "i"));
if (!patterns.length) {
  console.error("Give at least one pattern, e.g.  node tools/query/find.mjs Nightingale");
  process.exit(1);
}

const inst = install(argv);
const all = records(inst, [...new Set([...types, "KYWD"])]);
let n = 0;
for (const x of all.values()) {
  if (!types.includes(x.type)) continue;
  const full = name(x);
  const kw = keywords(x, all);
  const hay = [x.edid ?? "", full, ...(withKw ? kw : [])];
  if (!patterns.some((p) => hay.some((h) => p.test(h)))) continue;
  if (!argv.includes("--all") && x.type === "ARMO") {
    if (x.flags & 0x4 || /^(REQ_Ench_|Ench|REQ_NP_)/.test(x.edid ?? "")) continue;
  }
  n++;
  const row = {
    edid: x.edid, name: full, type: x.type, plugin: x.plugin, formId: x.identity,
    ...(x.type === "ARMO" ? { slots: slots(x), armor: armorType(kw), enchanted: Boolean(sub(x, "EITM")), template: Boolean(sub(x, "TNAM")) } : {}),
    ...(withKw ? { keywords: kw } : {}),
  };
  if (argv.includes("--json")) console.log(JSON.stringify(row));
  else {
    const extra = x.type === "ARMO" ? `${(row.armor || "-").padEnd(8)} ${row.slots.padEnd(18)} ${row.enchanted ? "E" : " "}${row.template ? "T" : " "}` : x.type;
    console.log(`${(full || "(no name)").padEnd(38)} ${extra} ${(x.edid ?? "").padEnd(44)} ${x.plugin}${withKw ? `\n    ${kw.join(" ")}` : ""}`);
  }
}
if (!argv.includes("--json")) console.log(`\n${n} found (E = enchanted, T = made from a template)`);
