/**
 * Render every armor set in sets.json from a LoreRim install into public/img/guides/armor/<id>.webp.
 *
 *   npm run render:armor -- --install "<LoreRim>" [--only id,id] [--blender <blender.exe>]
 *
 * Needs Blender 4.x with the PyNifly add-on (io_scene_nifly) and Python 3 with Pillow (`py -3`).
 * Steps: stage.mjs copies the winning meshes and textures out of the install, render.py renders
 * each set in Blender, webp.py trims and converts the result.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i === -1 ? null : argv[i + 1];
};

const blender =
  opt("--blender") ??
  ["C:/Program Files/Blender Foundation/Blender 4.5/blender.exe"].find(existsSync) ??
  "blender";
const stage = join(here, ".stage");
const pngDir = join(stage, "out");
const outDir = join(root, "public", "img", "guides", "armor");
mkdirSync(pngDir, { recursive: true });
// Every run's logs stay here for review: stage.log, and one Blender log per figure.
const logDir = join(stage, "logs");
mkdirSync(logDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

const stageLog = execFileSync(process.execPath, [join(here, "stage.mjs"), ...argv.filter((a, i) => a !== "--blender" && argv[i - 1] !== "--blender")], {
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
process.stdout.write(stageLog);
writeFileSync(join(logDir, "stage.log"), stageLog);

const manifest = JSON.parse(readFileSync(join(stage, "manifest.json"), "utf8"));
for (const set of manifest.sets) {
  if (!set.figures.length) {
    console.warn(`${set.name}: nothing to render`);
    continue;
  }
  process.stdout.write(`Rendering ${set.name} ... `);
  const pngs = [];
  for (let i = 0; i < set.figures.length; i++) {
    const png = join(pngDir, `${set.id}-${i}.png`);
    const log = execFileSync(blender, ["-b", "--python", join(here, "render.py"), "--", join(stage, "manifest.json"), set.id, String(i), png], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
    if (!log.includes("RENDERED")) {
      console.log("failed");
      console.log(log.split("\n").slice(-30).join("\n"));
      break;
    }
    for (const line of log.split("\n")) if (line.startsWith("UNSKINNED")) process.stdout.write(`\n    ${line.trim()}`);
    writeFileSync(join(logDir, `${set.id}-${i}.log`), log);
    pngs.push(png);
  }
  if (pngs.length === set.figures.length) {
    execFileSync("py", ["-3", join(here, "webp.py"), ...pngs, join(outDir, `${set.id}.webp`)], { stdio: "inherit" });
  }
}
