# Armor renders

Pictures of each armor set as worn, on a transparent background, rendered in Blender from the meshes and textures that win in a local LoreRim install. Written to `public/img/guides/armor/<id>.webp`.

```bash
npm run render:armor -- --install "C:\modding\modlists\LoreRim"              # every set in sets.json
npm run render:armor -- --install "C:\modding\modlists\LoreRim" --only ebony  # just one
```

Needs:

- **Blender 4.x** (`winget install BlenderFoundation.Blender.LTS.4.5`). Another location: `--blender <path to blender.exe>`.
- **PyNifly** ([BadDogSkyrim/PyNifly](https://github.com/BadDogSkyrim/PyNifly/releases)): unzip `io_scene_nifly.zip` into `%APPDATA%\Blender Foundation\Blender\4.5\scripts\addons\`. The render enables it itself.
- **Python 3 with Pillow** (`py -3`), for the WebP conversion.

## Adding a set

Add a line to `sets.json`. `armor` is the Requiem editor ID prefix: the four pieces are `<armor>_Body`, `_Head`, `_Hands` and `_Feet` (for example `REQ_Heavy_Ebony`). If a set does not follow that pattern, give `pieces`, a list of ARMO editor IDs, instead.

## Dolls, food and other items

The same pipeline renders items from their world model. `dolls.json` lists the Dolls guide's dolls (`item`: the MISC, ALCH or INGR editor ID, `rotate`: degrees about X, Y, Z to stand a model that lies down upright and facing the camera; the Hearthfire dolls need `[90, 0, 180]`):

```bash
npm run render:armor -- --install "C:\modding\modlists\LoreRim" --sets tools/armor-renders/dolls.json --out dolls
```

Pictures go to `public/img/guides/dolls/<id>.webp`; the card's `figure` row in `content/guides/dolls.json` points at them. Items get no mannequin head and no posing, a square render, and a width cap (900px) so a wide plate isn't huge.

The Food guide's dishes are listed in `foods.json`, written from the imported `content/game/food.json` by `node tools/armor-renders/food-list.mjs` (rerun it after an import that adds dishes). Each has `view`, the direction to the camera, set to look down on the dish from the front left. `src/guides/game.js` gives every dish card a `figure` row at `img/guides/food/<card id>.webp`, and `check:content` reports a dish without a picture.

```bash
npm run render:armor -- --install "C:\modding\modlists\LoreRim" --sets tools/armor-renders/foods.json --out food --aliases src/guides/food-pictures.js
```

Many dishes share a model (the meads, the sweet rolls, the dumplings). Items whose nif files are identical get one picture: the first is rendered, the rest are skipped and their old pictures deleted, and `--aliases` writes which picture each of them uses. `game.js` reads that file. `--dedupe-only` redoes just this from the last staging. Dishes whose models are different files that render the same (LoreRim patcher copies of one stew bowl) are listed by hand in `SAME` in `food-list.mjs`; to find more, compare the pictures (a mean difference near 0 at 64×64).

 To find a new item's orientation, render it with `--rotate x,y,z` added after the Blender arguments.

## How it works

1. `stage.mjs` reads every ARMO and ARMA record in the load order (the importer's reader), follows each piece to its male worn model, and copies that nif and every texture it names into `.stage/Data`. A file is taken from where the game would load it: loose files in MO2 mod priority (the top of `modlist.txt` wins), then BSAs in load order (`lib/bsa.mjs`, `lib/vfs.mjs`).
2. `render.py` runs in Blender. It imports each piece with its own armature (pieces whose bind poses disagree are torn apart when they share one), lowers the arms on all of them together, fits the camera and renders. Shapes with no textures (HDT-SMP collision bodies) are hidden, and bare skin shipped with an armor is drawn as a dark mannequin.
   A piece whose skinning doesn't reproduce the mesh at rest (Nightingale's boots came out crossed) is shown as modelled instead, and the run prints `UNSKINNED <shape>`. That's harmless for legs and helmets. On a gauntlet it means the hand won't follow the lowered arm, so check that picture.
3. `webp.py` trims the empty margin and saves a 640px-tall WebP (two figures side by side when a set has `figures`).

`.stage/` is scratch space and is not committed.

To review a batch, `py -3 tools/armor-renders/sheet.py <out.png>` makes a labelled contact sheet of every render (or of the files you name). The **render-armor** skill (`.claude/skills/render-armor/`) has the known defects and their fixes, and `tools/query/` finds the editor IDs to put in `sets.json`.
