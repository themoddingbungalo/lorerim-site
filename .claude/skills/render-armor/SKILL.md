---
name: render-armor
description: Render pictures of Skyrim armor sets as worn (transparent cut-outs, like an inventory preview) from the LoreRim install with Blender + PyNifly, and put them on the site. Use when asked to render, re-render or fix armor pictures, add an armor set or a unique armor to a guide, picture a new armor after a LoreRim update, or when an armor picture looks wrong (crossed boots, floating pieces, stray sheets, gaps, white patches).
---

# Render armor

The renders are made from the list itself, not screenshots: `tools/armor-renders/` follows each piece's winning ARMO → ARMA records to its male worn model, copies the nif and its textures out of the winning mod folder or BSA, and renders the set in Blender. `tools/armor-renders/README.md` explains the pipeline; this skill is how to drive it.

## Needs (this machine has them)

- **Blender 4.5 LTS** at `C:\Program Files\Blender Foundation\Blender 4.5\blender.exe` (`winget install BlenderFoundation.Blender.LTS.4.5`; elsewhere: `--blender <exe>`).
- **PyNifly** in `%APPDATA%\Blender Foundation\Blender\4.5\scripts\addons\io_scene_nifly` (unzip `io_scene_nifly.zip` from the BadDogSkyrim/PyNifly releases; `gh release download -R BadDogSkyrim/PyNifly -p io_scene_nifly.zip`). The render enables it itself.
- **Python 3 with Pillow** as `py -3` (`python` is not on PATH here).
- **The install**: `C:\modding\modlists\LoreRim` (the folder with `ModOrganizer.exe`, profile "Ultra").

## Render

```bash
npm run render:armor -- --install "C:/modding/modlists/LoreRim"                  # every set in sets.json
npm run render:armor -- --install "C:/modding/modlists/LoreRim" --only ebony,dragon
```

- Each figure takes about 20 seconds (Blender start-up and EEVEE); the full list is about 18 minutes. Run the whole list in the background (`run_in_background`) and wait for the notification; don't poll.
- Output: `public/img/guides/armor/<id>.webp`: the figure 640px tall plus a 3% margin above and below (678px), trimmed. Two `figures` in a set are joined side by side.
- Logs stay in `tools/armor-renders/.stage/logs/`: `stage.log` (which file each piece and texture came from, warnings) and `<id>-<figure>.log` (Blender's output, with `UNSKINNED` lines). The render-reviewer agent reads them.
- Lines to read in the output:
  - `missing textures: ...`: a texture the nif names isn't in the list. A missing diffuse means a wrong or white piece. A missing effect texture drops that effect shape. That's harmless for fur shells (`gray.dds`), but not when the set's look is a glow (Daedric's red seams are `effects\vaportile02.dds`). Before calling a texture absent, run `node tools/query/winner.mjs <path>`: LoreRim ships the vanilla texture archives inside a mod (see the query-lorerim skill).
  - `no such armor`: the editor ID in `sets.json` is wrong. Look it up with the query-lorerim skill.
  - `no human worn model`: the ARMO has no ARMA for the default or Nord race (beast-only, or a body mod's own race).
  - `UNSKINNED <shape>`: that piece's skinning didn't reproduce the mesh at rest, so it's shown as modelled. That's harmless on legs and helmets. On a gauntlet or sleeve it won't follow the lowered arm, so look at that picture.

## Dolls, food and other items

`--sets tools/armor-renders/dolls.json --out dolls` renders the Dolls guide's dolls (MISC world models) into `public/img/guides/dolls/`. `--sets tools/armor-renders/foods.json --out food --aliases src/guides/food-pictures.js` renders the Food guide's 157 dishes (about 40 minutes: run it in the background); regenerate `foods.json` with `node tools/armor-renders/food-list.mjs` after an import adds dishes, since `game.js` expects a picture for every dish and `check:content` fails without one. Dishes with byte-identical models share one picture: `--aliases` writes the map `game.js` reads, and the duplicates' pictures are deleted; always pass it for food. An entry is `{ "id", "name", "item": "<MISC/ALCH/INGR EDID>", "rotate"?: [x, y, z], "view"?: [x, y, z] }` (`view` is the direction to the camera; dishes use `[-0.45, 1, 0.75]` to look down on them). Dolls use `"rotate": [90, 0, 180]`: the Hearthfire dolls are modelled lying on their backs, and that rotation stands them up facing the camera. For a new item that comes out lying down or turned away, try rotations with `blender -b --python render.py -- .stage/manifest.json <id> 0 <out.png> --rotate x,y,z` and put the right one in the list. Items are rendered as modelled (no mannequin head, no pose). The doll cards in `content/guides/dolls.json` carry `id` = the render id and a first `figure` row.

## Add a set

1. Find the pieces' editor IDs: `node tools/query/find.mjs "<name or pattern>"` (see the query-lorerim skill). LoreRim's Requiem names follow `REQ_<Heavy|Light>_<Material>_<Body|Head|Hands|Feet>`; CC and mod armor keep their own names (`ccBGSSSE025_ArmorAmberCuirass`, renamed `REQ_NULL_cc...` when Requiem nulls the original).
2. Add a line to `tools/armor-renders/sets.json`:
   - `{ "id": "ebony", "name": "Ebony Armor", "armor": "REQ_Heavy_Ebony" }` when the four Requiem pieces exist;
   - `"pieces": [EDIDs]` otherwise (a missing piece just leaves it out, e.g. Vampire has no hood);
   - `"figures": [{ "armor": ... }, { "pieces": [...] }]` for two figures side by side (light and heavy versions).
   - `name` must equal the card's `name` in `content/guides/armor.json`: that is how a card and its picture are matched.
3. `npm run render:armor -- --install ... --only <id>`.
4. In `content/guides/armor.json`, give the card a first row `{ "c": "figure", "src": "img/guides/armor/<id>.webp", "alt": "<name>, as worn" }`. `check:content` reports a picture named there that doesn't exist.

## Review: always look before using a render

Make a contact sheet and read it with the Read tool:

```bash
py -3 tools/armor-renders/sheet.py "<scratchpad>/sheet.png"                      # every render, small: an overview
py -3 tools/armor-renders/sheet.py --height 560 "<scratchpad>/sheet.png" public/img/guides/armor/ebony.webp ...   # a few, large enough to judge
```

For a whole batch, hand the sheet to the **render-reviewer** agent (`.claude/agents/render-reviewer.md`): a second look that isn't the one that made the renders. Known defects and their fixes:

| You see | Cause | Fix |
| --- | --- | --- |
| White or untextured blobs (thighs, torso) | HDT-SMP physics collision shapes | Already hidden: shapes with no textures. A new case means a shape whose texture failed to load: check `missing textures` |
| Huge sheets or spikes around the figure | A piece's bind pose disagrees with the armature it shares | Already fixed: each piece gets its own armature. A new case: run `render.py` with `--debug` and read the `SIZE` lines for the exploding shape |
| A piece crossed or shifted (boots meeting in the middle) | Skinning that doesn't match PyNifly's armature | Already handled by the skin check (`UNSKINNED`). Lower `SKIN_TOLERANCE` in `render.py` if a subtler case slips through |
| Odd colour (green skirts, black hands) | Often the real texture or the mannequin | Check the staged diffuse in `.stage/Data/textures/...` (Golden Saint's and Dark Seducer's skirts are painted green) before calling it a defect |
| Gaps between pieces (floating boots, bare thighs) | The armor shows skin and ships a body shape textured `actors\character\...` | Already drawn as a dark mannequin. A gap with no body shape is an armor that really leaves the leg bare |
| Gauntlets detached from the sleeves | One of the two was left unposed by the skin check | Read `UNSKINNED`; consider `pieces` without that part |
| A signature glow missing (Daedric's red seams) | The glow is its own `BSEffectShaderProperty` shape (`MaleTorsoGlow` and so on), hidden when its texture isn't found | Fixed for vanilla: the resolver now finds the base game's archives in mod folders. A new case: `winner.mjs` the texture from `missing textures` |
| A whole piece evenly lifted, too light for its texture | PyNifly's shader mixes the nif's emissive colour with a Glow Map input that defaults to white | Fixed in `render.py` (no glow map: emit only the nif's own colour). Compare the diffuse in `.stage/Data` with the render |
| Background showing between helmet and collar | The mannequin had no head or neck | Fixed: figures get the vanilla male head (`manifest.head`) as mannequin, as in game, unless a piece fills the Head biped slot (`coversHead` in the manifest), as full helmets and masks do |
| Mannequin face pushing through a mask (Dwarven, Chitin) | A face-covering piece without the Head slot, so the head was added | Give that set `pieces` without the head, or check the helmet's slots with `node tools/query/find.mjs` |
| Too dark, lost on the page | Lighting/exposure | `area(...)` energies and `exposure` in `render.py`. Change them for all sets, never one |

Debug one figure directly:

```bash
"/c/Program Files/Blender Foundation/Blender 4.5/blender.exe" -b --python tools/armor-renders/render.py -- tools/armor-renders/.stage/manifest.json <id> <figure index> "<abs path>/out.png" --debug
```

`--debug` prints each shape with its textures (`SHAPE`), arm bones (`BONES`), deformed sizes (`SIZE`) and mannequin swaps. The manifest comes from the last `stage.mjs` run; rerun `node tools/armor-renders/stage.mjs --install ... --only <id>` after editing `sets.json`.

## Finish

- Rerender every set after changing `render.py` (lighting, pose, filters): the pictures must match each other.
- Then the check-site skill: `check:content`, build, `check:site -- --pages /guides/character/armor/ --shots`, and look at both widths.
- Commit the `.webp` files with the `sets.json`/`armor.json` change. `.stage/` is scratch and ignored.
