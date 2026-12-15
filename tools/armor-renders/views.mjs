/**
 * Render one staged figure from several sides at once and make a contact sheet: for choosing a
 * follower's camera ("view") and checking a pose (a bow lying flat, a weapon out of the hand, legs
 * cutting through a skirt) from angles the final picture hides. Uses the last staging: run
 * stage.mjs (or render:armor) for the set first.
 *
 *   node tools/armor-renders/views.mjs <set id> [--views "x,y,z x,y,z ..."] [--figure N] [--head]
 *                                      [--out <sheet.png>] [--blender <exe>] [--stage <dir>] [-- <render.py flags>]
 *
 * Default views: front-left (the armor default), front, front-right, right side, back. A view is
 * the direction from the figure to the camera (the figure faces +Y, its right is +X). --head adds
 * a sheet of the faces, large, for hair colour and the neck line. Flags after -- go to render.py
 * (--debug). Pictures go to .stage/out/views/, the sheet to --out (default .stage/out/views/<id>.png).
 */
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const all = process.argv.slice(2);
const dash = all.indexOf("--");
const argv = dash === -1 ? all : all.slice(0, dash);
const extra = dash === -1 ? [] : all.slice(dash + 1);
const opt = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : null);
const id = argv.find((a, i) => !a.startsWith("--") && !["--views", "--figure", "--out", "--blender", "--stage"].includes(argv[i - 1]));
if (!id) {
  console.error('usage: node tools/armor-renders/views.mjs <set id> [--views "x,y,z ..."] [--head] [--out sheet.png]');
  process.exit(1);
}
const blender = opt("--blender") ?? ["C:/Program Files/Blender Foundation/Blender 4.5/blender.exe"].find(existsSync) ?? "blender";
const stage = opt("--stage") ? resolve(opt("--stage")) : join(here, ".stage");
const manifest = join(stage, "manifest.json");
if (!existsSync(manifest)) throw new Error("No staging: run stage.mjs (or npm run render:armor) for the set first");
const outDir = join(stage, "out", "views");
mkdirSync(outDir, { recursive: true });

const NAMED = { "front-left": "-0.45,1,0.08", front: "0,1,0.05", "front-right": "0.9,0.4,0.08", right: "1,0,0.05", back: "-0.5,-1,0.1" };
const views = opt("--views") ? opt("--views").split(/\s+/).map((v) => [v, v]) : Object.entries(NAMED);
const figure = opt("--figure") ?? "0";

const run = ([label, v]) =>
  new Promise((done, fail) => {
    const png = join(outDir, `${id}-${label.replace(/[^\w-]+/g, "_")}.png`);
    execFile(blender, ["-b", "--python", join(here, "render.py"), "--", manifest, id, figure, png, "--view", v, ...extra],
      { maxBuffer: 64 << 20 }, (err, stdout) => {
        if (!/RENDERED/.test(stdout)) return fail(new Error(`${label}: render failed\n${(stdout || "").split("\n").filter((l) => /Error|Traceback|line \d/.test(l)).join("\n")}${err ? `\n${err.message}` : ""}`));
        console.log(`  ${label} (${v}) -> ${png}`);
        done(png);
      });
  });

// Three at a time: each Blender takes about a gigabyte.
const pngs = [];
for (let i = 0; i < views.length; i += 3) pngs.push(...(await Promise.all(views.slice(i, i + 3).map(run))));

const sheet = opt("--out") ?? join(outDir, `${id}.png`);
execFileSync("py", ["-3", join(here, "sheet.py"), "--height", "560", sheet, ...pngs], { stdio: "inherit" });
console.log(`sheet -> ${sheet}`);

if (argv.includes("--head")) {
  const heads = sheet.replace(/\.png$/i, "-heads.png");
  // The top fifth of each figure, scaled up, side by side.
  const py = `
import sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
tiles = []
for f in files:
    im = Image.open(f).convert("RGBA"); b = im.getbbox()
    h = (b[3] - b[1]) // 5
    top = im.crop((b[0], b[1], b[2], b[1] + h // 2)).getbbox()  # the head: what's opaque at the top
    cx = b[0] + (top[0] + top[2]) // 2 if top else (b[0] + b[2]) // 2
    crop = im.crop((cx - h, b[1] - 10, cx + h, b[1] + h + 10))
    bg = Image.new("RGBA", crop.size, (40, 40, 44, 255)); bg.alpha_composite(crop)
    tiles.append(bg.convert("RGB").resize((360, int(360 * crop.height / crop.width))))
s = Image.new("RGB", (sum(t.width for t in tiles) + 8 * len(tiles), max(t.height for t in tiles)), (27, 27, 30))
x = 0
for t in tiles:
    s.paste(t, (x, 0)); x += t.width + 8
s.save(out)
`;
  execFileSync("py", ["-3", "-c", py, heads, ...pngs], { stdio: "inherit" });
  console.log(`heads -> ${heads}`);
}
