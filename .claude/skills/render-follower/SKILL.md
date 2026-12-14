---
name: render-follower
description: Render a LoreRim follower (or any NPC) as they appear in game, in their default gear, posed from the game's own animations (a combat idle, a bow drawn and aimed), holding their own weapon and carrying others, on a transparent background, and put the picture on the Followers page. Use when asked to render, pose or re-render a follower, picture a character with their weapon, change a follower's pose, camera or hair colour, or add a follower entry with a picture.
---

# Render a follower

Followers are rendered by the same tool as the armor pictures (`tools/armor-renders/`, Blender + PyNifly, from the list's own files): their FaceGen head, default outfit and skin, posed from a frame of one of the game's animations and holding their weapons as the game does. Read the render-armor skill's "Needs" section for Blender, PyNifly and Pillow; `tools/armor-renders/README.md` (Followers) for how the pose works. This skill is how to drive it.

**Pose from the game, never by hand.** The user turned down a hand-built (IK, numbers-for-angles) samurai pose as stiff, and that code was removed. Every pose comes from an `.hkx` animation in the list, ideally the follower's own.

## 1. Find out who they are

```bash
node tools/query/npc.mjs "^018Auri$" --places
```

It prints race, sex, the default outfit (what will be rendered), the weapons and ammo they carry (with each weapon's kind and model; ammo with its nocked projectile model), the FaceGen head, and with `--places` the cells they're placed in. Use their **own** weapons: the user asked for that explicitly ("make sure you are using her sword not some generic one"). A follower may carry a unique weapon (Koroshi) and a generic one (an Ebony Bow); the unique one goes in hand, the other can be `sheathed`. A placement in a hidden cell (Marker Storage) means a quest moves them in later; Nexus pages can't be fetched (403), so the cells are the evidence for "Where to find them".

## 2. Find their animations

```bash
node tools/armor-renders/find-anims.mjs 018Auri          # idles, draws, blocks; --all for everything
```

It lists the folders that target this NPC (DAR `DynamicAnimationReplacer\<plugin>\<form>\`, DAR custom conditions, OAR configs naming them), as Data paths ready for `followers.json`, with the OAR description. What worked:

| Follower | Pose | `anim` (under `meshes/actors/character/animations/`) |
| --- | --- | --- |
| Auri | bow drawn, aiming | `DynamicAnimationReplacer/018Auri.esp/00000D63/bow_drawheavy.hkx` (last frame), legs from `.../female/mt_idle.hkx` frame 1 |
| Katana | combat idle | `OpenAnimationReplacer/KatanaAnims/K 1hm/1hm_idle.hkx` frame 1 |
| Megara, Shale | combat idle | `OpenAnimationReplacer/KatanaAnims/M/1hm_idle.hkx`, `.../S/1hm_idle.hkx` |

A combat idle (`1hm_idle`) is a natural standing pose with the weapon out. A draw's last frame is the full draw. With nothing of their own, vanilla ones are in the BSAs (`meshes\actors\character\animations\1hm_idle.hkx`, `female\mt_idle.hkx`).

## 3. Add them to `tools/armor-renders/followers.json`

```json
{ "id": "auri", "name": "Auri", "npc": "018Auri", "weapon": "REQ_Weapon_Bone_Bow", "arrow": "018BoneArrow",
  "anim": "meshes/.../bow_drawheavy.hkx", "legs": "meshes/.../female/mt_idle.hkx", "legsFrame": 1, "spread": 6,
  "view": [0.9, 0.4, 0.08] }
```

| Field | What it does |
| --- | --- |
| `npc` | NPC editor ID |
| `anim`, `frame` | the pose: a `.hkx` under Data, and its frame (default the last) |
| `weapon` | WEAP held: on the WEAPON node, or the SHIELD node (left hand) for a bow or crossbow |
| `arrow` | AMMO nocked: its projectile model on the WEAPON node, the bowstring pulled to its nock |
| `sheathed` | WEAP list carried: each on its kind's sheath node (`WeaponBow` across the back, `WeaponSword` at the hip...) |
| `legs`, `legsFrame`, `spread` | hips and legs from another animation, turned to face the same way; `spread` degrees each leg turns out at the hip |
| `hairTint` | scales the hair colour baked into the head (default 1) |
| `view` | direction to the camera, `[x, y, z]`: the figure faces +Y, its right is +X |
| `add` | extra ARMO editor IDs worn over the outfit |

## 4. Look from every side before choosing

```bash
node tools/armor-renders/stage.mjs --install "C:/modding/modlists/LoreRim" --sets tools/armor-renders/followers.json --only auri
node tools/armor-renders/views.mjs auri --head            # 5 sides + faces, ~25 s; Read the two sheets it prints
node tools/armor-renders/views.mjs auri --views "0.3,1,0.08 0.9,0.6,0.08"   # compare candidate cameras
```

A bow lying flat or a sword out of the hand is often only visible from the side or above (`--views "1,0,0.05 0.05,0.2,1"`). Add `-- --debug` for render.py's shape list (`WEAPONSHAPE`, `HAIRTINT`, `SIZE`, `STRING pulled`).

Choosing the camera: the face, the outfit and the weapon should all read. What the user picked: Auri `[0.9, 0.4, 0.08]` (side-on archer, outfit front-on, face in profile along the arrow), Katana, Megara and Shale `[0.3, 1, 0.08]` (from the front, a little to their left).

## Known problems and fixes

| You see | Cause | Fix |
| --- | --- | --- |
| Pelvis on the floor, body folded | The animation played on the race's nif skeleton (XPMSE has extra nodes between COM and pelvis) | Already handled: `pose.py` plays it on the Havok skeleton and retargets by name |
| Deep crouch, skirt spread and clipping, legs look bulky | Combat draws crouch wide | `legs` from a standing idle (`female/mt_idle.hkx` frame 1), `spread` 4-6 for a natural gap; the user liked 6 |
| Feet together, stiff | Idle legs with no gap | `spread: 6` |
| Bow along the aim line, like a rifle | Held on the wrong node or axes | Bows go on SHIELD (stage.mjs picks it from the WEAP's animation type 7/9); node axes come from the nif's rest node |
| A quiver full of arrows in the hand | The AMMO's own model is the quiver | Already handled: the PROJ's model is used |
| A long grey cone from the arrow | The projectile's flight trail (`Flow`, `trailShort`) | Already hidden in `hang_weapon` |
| Bowstring straight, or a wide wedge at the top | String bones not pulled, or the tie loop dragged | Already handled by `draw_string` (pulls Bow_StringBone1/2, keeps the tie on the limb, bends limbs 12°) |
| Lower half of the string through the chest | The draw puts the hand there | Standing `legs` moved the hips and freed it for Auri |
| Hair too light (black hair grey-brown) | Studio light on the game's tint strength | `hairTint: 0.5` (Katana). Don't change `TINT_SCALE` for all: it would darken Auri's copper red. Check with `views.mjs --head` |
| Weapon floats off the hand after `legs` | Weapon node placed in absolute space | Already handled: placed off the nearest hand (or its parent node) |
| Two animations, one timeline | Each import moves the scene frame | Already handled: `import_animation` freezes the pose and drops the action |

## 5. Render and put it on the page

```bash
npm run render:armor -- --install "C:/modding/modlists/LoreRim" --sets tools/armor-renders/followers.json --out followers --only auri
```

Output: `public/img/guides/followers/<id>.webp`, 678px tall, trimmed. In `content/guides/followers.md`, the follower's picture line becomes `![Auri](/img/guides/followers/auri.webp "figure")`: the `"figure"` title shows a transparent render whole and unframed (instead of cropped to 460px like a screenshot). `git rm` the old promo picture it replaces. A new follower is a `## Name` section (picture, a short description from their records and the mod's own words, `**Where to find her:**` from `npc.mjs --places`); don't state what the evidence doesn't show, and tell the user which lines are inferred.

## Finish

- Show the user the picture (dark background preview) before it goes on the page; poses are a matter of taste.
- The check-site skill with `--pages /guides/world/followers/ --shots`; look at both widths.
- Commit the `.webp`, `followers.json` and page change together. `.stage/` is scratch.
- For a second look at a batch, the **render-reviewer** agent covers follower renders too.
