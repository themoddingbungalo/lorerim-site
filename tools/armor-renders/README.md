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

## Followers

`followers.json` lists characters by NPC editor ID (`npc`), rendered as they appear in game: the FaceGen head the list ships for them, their default outfit on their race and sex (the `_0`/`_1` mesh picked from their weight), and their race's skin where the outfit leaves it bare. `add` puts other armor on them (gear from their inventory, or chosen for a follower who has no outfit).

```bash
npm run render:armor -- --install "C:\modding\modlists\LoreRim" --sets tools/armor-renders/followers.json --out followers
```

A follower can strike a pose from one of the game's own animations instead of standing with arms down:

- `anim` is the animation, a `.hkx` path under Data (a follower's own animations are often in a DAR/OAR folder named after their plugin and form ID, as Auri's are in Axarien's Animations). `frame` picks the frame (default the last: the end of a draw).
- `legs` (another `.hkx`, `legsFrame` default the last) takes the hips and legs from a second animation, turned so the hips face the same way: a combat draw crouches wide and spreads the outfit, so Auri draws on the legs of her standing idle (`female/mt_idle.hkx`, frame 1). `spread` turns each of those legs out at the hip by that many degrees, feet kept flat (Auri: 6, a small gap between her legs).
- `weapon` (a WEAP editor ID) is held where the game holds it: the WEAPON node, or the left hand's SHIELD node for a drawn bow or crossbow.
- `sheathed` (WEAP editor IDs) are carried, not held: each hangs on the node the game sheathes its kind on (a bow on `WeaponBow`, across the back; a sword on `WeaponSword`, at the hip), posed with the body, and keeps its scabbard shapes. Where the weapon's model has a `<model>Sheath.nif` beside it (New Legion's Imperial Sword: the scabbard alone, which the game draws round the sheathed weapon), that hangs on the same node too. Katana carries her Ebony Bow, Lucien his Imperial Sword.
- Every piece is posed by the skeleton's bone moves; a piece whose bone sits more than 20 units off the skeleton's (Lulu's Inigo head has `NPC Head` at the origin) is moved onto it first, as the game draws it.
- A beast tail with physics bones (HDT) is drawn unskinned; `hang_tail` carries it with the pelvis and bends it down `tailDroop` degrees along its length (default 65).
- Skin and hair colour are applied after posing: the body is matched to the face where they meet at the neck, as drawn.
- A FaceGen head's vertices more than 60 units from the middle of the head are dropped: Gore's lashes and eye pieces carry some about 235 units above it, which don't show in game but would shrink the figure in the frame.
- `outfit` renders a follower in another of their outfits; pieces that share one nif (Othriel's greaves, gauntlets and pauldrons) load it once. A weapon's blood effect shapes (`BloodFX`, `BloodLight`) are hidden with its blood decals.
- A model path that already starts with `Meshes\` (Taliesin's dagger) is read once, as the game does: `normPath` drops the doubled folder.
- An outfit's shield (body slot 39) isn't worn on the body: it is staged as `shield` and hung on the posed SHIELD node, on the left forearm.
- An addon's alternate texture sets (MO2S/MO3S) are read: a texture the nif names but the list doesn't have is staged from the alternate of the same file name (Remi's backpack).
- `arrow` (an AMMO editor ID) puts its projectile model on the WEAPON node, where a bow draw carries it, and pulls the bowstring back to its nock (the limbs bend a little too).
- `frame` may be a fraction (0.5: halfway), for long idles that move.
- `parts` poses a limb from another animation (`root`: its top bone, as `NPC Clavicle.L`), relative to the body: Megara's left arm is from a spell idle.
- `weaponModel` shows another model for the held weapon (a Data path), to compare a record's versions.
- `plant` stands the held weapon upright on the floor in the right hand (`at`: [x, y] of the hand, `grip`: its height; the forearm level, the wrist straight, the forearm rolled until the grip stands up; `swing`: degrees the whole arm then turns out from the shoulder), and `light` draws a ball of light above a palm (`at`: put that hand there, palm up, first; `lift`: how far above it; `arcs`: threads of lightning round it). These are the only placements made by hand, for what no animation in the list does; `--no-light` after the Blender arguments leaves the light out to judge the hand.
- `hairTint` scales the hair colour baked into the head (default 1). Katana's black hair renders grey-brown under the studio light at the game's strength, so hers is 0.5.
- `view` is the direction to the camera, `[x, y, z]` (the character faces +Y, their right is +X). `--view x,y,z` after the Blender arguments tries another one.

Two helpers: `node tools/armor-renders/find-anims.mjs <NPC editor ID>` lists the animations the list gives that NPC (DAR folders, OAR configs naming them), and `node tools/armor-renders/views.mjs <id> [--head]` renders the last staging from five sides (and the faces) into one sheet, to choose `view` and check a pose. The render-follower skill walks through it all.

`pose.py` does this. PyNifly (30.4 or later reads Skyrim SE `.hkx`) plays the animation on the game's Havok skeleton (`skeleton_female.hkx` or `skeleton.hkx`), and each bone's turn is copied onto the race's nif skeleton by name. The animation isn't played on the nif skeleton directly: XPMSE's nif has extra nodes the animation's keys don't know about (between COM and pelvis, for one), and the pelvis lands on the floor. The weapon node is taken from the Havok skeleton, turned onto the nif node's own axes.

PyNifly imports the colours a character's look is made of but doesn't draw them, so `render.py` adds them the way the game's shader does, in gamma space: the hair tint baked into the head (hair, brows, beard), the face tint map (`facetint/<plugin>/<id>.dds`), and on bare skin the face's own material, its colour matched to the face where the two meet so there is no line at the neck.

## Creatures (pets)

`pets.json` lists creature pets the same way, by NPC editor ID, rendered into the followers folder:

```bash
npm run render:armor -- --install "C:\modding\modlists\LoreRim" --sets tools/armor-renders/pets.json --out followers
```

An NPC whose race's skeleton isn't under `actors\character\` is a creature (stage.mjs `stageCreature`). It gets no FaceGen head and no skin tints. Its body is the skin's worn models (the NPC's own skin, else the race's: `WNAM` ARMO → ARMA, for its race or the race's armor race) plus its default outfit (`"outfit": false` leaves it out, as for Arachnia's spit effect; `add` puts more on); as in game, a skin addon on a slot the outfit covers isn't drawn (the Elytra nymph pets' pet body replaces their wild one). An addon's alternate texture sets (`MO2S`) replace the nif's textures on the shapes they name: that is the coat (Thistle's, Arachnia's, Potema's `ElytraDementia.dds`). It is posed on the race's skeleton (`ANAM`) from the Havok skeleton beside it (`skeleton.hkx` next to `skeleton.nif`); a mod skeleton without one (Mihail's house cat, the shroom beetles) uses the one of the animation's creature (`meshes\actors\skeever\animations\...` → `meshes\actors\skeever\character assets\skeleton.hkx`), or `animSkeleton` names it. The two share bone names and size, so each bone simply takes the animation's place and turn (`pose.retarget_creature`). `anim` is one of the creature's own idles under `meshes\actors\<creature>\animations\` (most are in `Skyrim - Animations.bsa`: `mt_idle.hkx`, `mainidle.hkx`), `frame` 1 for the standing pose; `view` as for followers (pets use `[-0.6, 1, 0.3]`, from the front left and a little above). The frame is landscape, so a wide pet is capped at 900px wide instead of 640px tall. `add` puts ARMO on it.

Two creature fixes in `render.py`: a texture that an opaque shape and an alpha-tested shape share loses its alpha in PyNifly (the skeever's whiskers drew as black flaps), so alpha-tested shapes get their own copy; and the skin check allows 2.5 units (fur shells over a hare's bind pose are 1.7 off); `skinTolerance` raises it for one pet (the shroom beetle's mesh is 4.2 off its skeleton at rest and poses cleanly at 6).

## How it works

1. `stage.mjs` reads every ARMO and ARMA record in the load order (the importer's reader), follows each piece to its male worn model, and copies that nif and every texture it names into `.stage/Data`. A file is taken from where the game would load it: loose files in MO2 mod priority (the top of `modlist.txt` wins), then BSAs in load order (`lib/bsa.mjs`, `lib/vfs.mjs`).
2. `render.py` runs in Blender. It imports each piece with its own armature (pieces whose bind poses disagree are torn apart when they share one), lowers the arms on all of them together, fits the camera and renders. Shapes with no textures (HDT-SMP collision bodies) are hidden, and bare skin shipped with an armor is drawn as a dark mannequin.
   A piece whose skinning doesn't reproduce the mesh at rest (Nightingale's boots came out crossed) is shown as modelled instead, and the run prints `UNSKINNED <shape>`. That's harmless for legs and helmets. On a gauntlet it means the hand won't follow the lowered arm, so check that picture.
3. `webp.py` trims the empty margin and saves a 640px-tall WebP (two figures side by side when a set has `figures`).

`.stage/` is scratch space and is not committed.

To review a batch, `py -3 tools/armor-renders/sheet.py <out.png>` makes a labelled contact sheet of every render (or of the files you name). The **render-armor** skill (`.claude/skills/render-armor/`) has the known defects and their fixes, and `tools/query/` finds the editor IDs to put in `sets.json`.
