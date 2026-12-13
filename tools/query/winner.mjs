/**
 * Which mod or archive a game file comes from in the installed list, as the game would load it:
 * loose files by MO2 priority (top of modlist.txt wins), then BSAs by load order.
 *
 *   node tools/query/winner.mjs [--copy <dir>] <data path> [<data path> ...]
 *
 *   e.g.  node tools/query/winner.mjs meshes/armor/ebony/m/cuirass_1.nif textures/armor/ebony/m/ebonyarmorbodym.dds
 *   --copy <dir>  also copy each winning file to <dir>/<data path> (out of its archive if need be)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Vfs } from "../armor-renders/lib/vfs.mjs";
import { install, opt, positional } from "./lib.mjs";

const argv = process.argv.slice(2);
const paths = positional(argv, ["--install", "--copy"]);
const copy = opt(argv, "--copy");
if (!paths.length) {
  console.error("Give a data path, e.g.  node tools/query/winner.mjs meshes/armor/ebony/m/cuirass_1.nif");
  process.exit(1);
}
const vfs = new Vfs(install(argv));
for (const p of paths) {
  const hit = vfs.locate(p);
  console.log(`${p}\n  ${hit ? `${hit.kind === "bsa" ? "in archive" : "loose"}: ${hit.source}` : "not found"}`);
  if (hit && copy) {
    const out = join(copy, p.replace(/^[\\/]+/, ""));
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, vfs.read(p));
    console.log(`  copied to ${out}`);
  }
}
