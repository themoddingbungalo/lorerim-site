/**
 * The animations the list gives one NPC of their own: the .hkx files a follower's render can pose
 * from (followers.json "anim" and "legs"). Looks through every enabled mod's loose
 * meshes\actors\character\animations for
 *   - DAR actor folders: DynamicAnimationReplacer\<plugin>\<form ID>\ (Auri's, in Axarien's Animations);
 *   - DAR custom conditions: _CustomConditions\<n>\_conditions.txt naming the NPC (IsActorBase);
 *   - OAR submods: a config.json whose conditions name the NPC (Katana's mod: KatanaAnims\K 1hm).
 *
 *   node tools/armor-renders/find-anims.mjs <NPC editor ID> [--all] [--install <LoreRim>]
 *
 * Prints each folder (as a Data path, ready for followers.json) with its files; without --all, only
 * the poses worth trying (idles, draws, aims, blocks). Vanilla animations, shared by everyone, are
 * in the BSAs: meshes\actors\character\animations\(female\)<name>.hkx.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { install, positional, records } from "../query/lib.mjs";

const argv = process.argv.slice(2);
const [edid] = positional(argv, ["--install"]);
if (!edid) {
  console.error("usage: node tools/armor-renders/find-anims.mjs <NPC editor ID> [--all]");
  process.exit(1);
}
const inst = install(argv);
const npc = [...records(inst, ["NPC_"]).values()].find((r) => r.type === "NPC_" && r.edid?.toLowerCase() === edid.toLowerCase());
if (!npc) {
  console.error(`No NPC with editor ID ${edid}`);
  process.exit(1);
}
const [plugin, hex] = npc.identity.split("|");
const id = parseInt(hex, 16);
console.log(`${npc.edid}: ${plugin} ${id.toString(16).toUpperCase().padStart(8, "0")}`);

const WORTH = /idle|draw|aim|block|ready|stance|pose/i;
const roots = [join(inst.installDir, "overwrite"), ...inst.enabledMods.map((m) => join(inst.installDir, "mods", m))];
const sameForm = (v) => {
  const n = typeof v === "number" ? v : parseInt(String(v).replace(/^0x/i, ""), 16);
  return (n & 0xffffff) === (id & 0xffffff);
};

/** Does an OAR condition tree name this NPC? */
function namesNpc(node) {
  if (Array.isArray(node)) return node.some(namesNpc);
  if (!node || typeof node !== "object") return false;
  if (typeof node.pluginName === "string" && node.pluginName.toLowerCase() === plugin && node.formID !== undefined && sameForm(node.formID)) return true;
  return Object.values(node).some(namesNpc);
}

const found = [];
for (const root of roots) {
  const anims = join(root, "meshes", "actors", "character", "animations");
  if (!existsSync(anims)) continue;
  walk(anims, (dir, files) => {
    const rel = relative(root, dir).replace(/\\/g, "/");
    const lower = rel.toLowerCase();
    let why = null;
    const dar = lower.match(/dynamicanimationreplacer\/([^/]+)\/([0-9a-f]{1,8})(\/|$)/);
    if (dar && dar[1] === plugin && sameForm(dar[2])) why = "DAR actor folder";
    if (!why && files.some((f) => f.toLowerCase() === "_conditions.txt")) {
      const text = readFileSync(join(dir, files.find((f) => f.toLowerCase() === "_conditions.txt")), "utf8");
      const re = new RegExp(`"${plugin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"\\s*\\|\\s*0x0*([0-9a-f]+)`, "gi");
      if ([...text.matchAll(re)].some((m) => sameForm(m[1]))) why = "DAR conditions";
    }
    if (!why && files.some((f) => f.toLowerCase() === "config.json")) {
      try {
        const cfg = JSON.parse(readFileSync(join(dir, "config.json"), "utf8"));
        if (namesNpc(cfg.conditions)) why = `OAR "${cfg.name ?? ""}"${cfg.description ? `: ${cfg.description}` : ""}`;
      } catch {
        // not an OAR config
      }
    }
    if (why) found.push({ mod: relative(join(inst.installDir, "mods"), root), rel, why, dir });
  });
}

if (!found.length) console.log("Nothing of their own: use vanilla animations (see the header of this file), or look for combat mods with conditions on their race or weapon.");
for (const f of found) {
  console.log(`\n${f.rel}/\n  ${f.why}\n  from ${f.mod}`);
  const files = listHkx(f.dir).filter((p) => argv.includes("--all") || (WORTH.test(p) && !/walk|run|turn|sprint/i.test(p)));
  for (const p of files) console.log(`    ${p}`);
  if (!files.length) console.log("    (no idles or draws: --all lists everything)");
}

function walk(dir, fn) {
  const entries = readdirSync(dir, { withFileTypes: true });
  fn(dir, entries.filter((e) => e.isFile()).map((e) => e.name));
  for (const e of entries) if (e.isDirectory()) walk(join(dir, e.name), fn);
}

/** .hkx files in a folder and its subfolders (female\, XPMSE\), as paths relative to it. */
function listHkx(dir, prefix = "") {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isFile() && e.name.toLowerCase().endsWith(".hkx")) out.push(prefix + e.name);
    else if (e.isDirectory() && !/^_customconditions$|^[0-9a-f]{8}$/i.test(e.name)) out.push(...listHkx(join(dir, e.name), `${prefix}${e.name}/`));
  }
  return out;
}

