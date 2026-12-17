| Head at the feet (or face down) | The FaceGen head has its `NPC Head` bone at the origin, the mesh offset to match (Lulu's Inigo) | Already handled: `copy_pose` moves a bone more than 20 units off the skeleton's onto it, keeping its own orientation |
| Figure tiny in a big empty frame | A head part has vertices far from the head (Gore's lashes and eye pieces: about 235 units above it); `--debug` `SIZE` lines show a part hundreds of units tall | Already handled: `drop_stray_vertices` drops head vertices more than 60 units from the middle of the head |
| Stripes of colour along a blade | The weapon nif's blood effect shapes (`BloodFX`, `BloodLight`) drawn as plain meshes | Already handled: `hang_weapon` hides them with the blood decals |
| A shield lying flat on the floor | An outfit's shield (slot 39) isn't skinned; the game hangs it on the SHIELD node | Already handled: stage.mjs stages it as `shield`, render.py hangs it on the posed SHIELD node |
| Tail sticking straight out behind | An HDT tail's skin doesn't reproduce it at rest, so it is drawn unskinned (`UNSKINNED khajiitTailOUT`) | Already handled: `hang_tail` carries it with the pelvis and bends it down (`tailDroop`). In a turned stance (a bow idle) it is behind him, so check from the back |
| A piece drawn without textures (or left out) | Its nif names textures that aren't there; the addon's alternate texture sets (MO2S/MO3S) point elsewhere (Remi's backpack) | Already handled: `stageModel` stages the alternate of the same file name under the path the nif names |
| Hands, neck and shoulders grey while the face is pink | The skin is matched to the face at the neck seam; a FaceGen head off its bones (above) isn't at the neck until posed | Already handled: the tints are applied after posing, on the meshes as drawn. `--debug` prints `SKINMATCH` with the gain; no line means no seam was found |
---
name: render-follower
description: Render a LoreRim follower (or any NPC) as they appear in game, in their default gear, posed from the game's own animations (a combat idle, a bow drawn and aimed), holding their own weapon and carrying others, on a transparent background, and put the picture on the Followers page. Use when asked to render, pose or re-render a follower, picture a character with their weapon, change a follower's pose, camera or hair colour, or add a follower entry with a picture.
---

# Render a follower

Followers are rendered by the same tool as the armor pictures (`tools/armor-renders/`, Blender + PyNifly, from the list's own files): their FaceGen head, default outfit and skin, posed from a frame of one of the game's animations and holding their weapons as the game does. Read the render-armor skill's "Needs" section for Blender, PyNifly and Pillow; `tools/armor-renders/README.md` (Followers) for how the pose works. This skill is how to drive it.

**Pose from the game, by hand only where no animation can.** The user turned down a whole hand-built (IK, numbers-for-angles) samurai pose as stiff. Every pose starts from an `.hkx` animation in the list, ideally the follower's own; mix in parts of other animations (`parts`, `legs`) before placing anything by hand. Only what no animation in the list does is placed by hand, one limb at a time: Megara's staff planted on the floor (`plant`) and her palm turned up for a spell (`light.at`).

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
| Shale | spellsword: sword back, lightning raised in his left hand | `OpenAnimationReplacer/KatanaAnims/S 1hm spell idle/mlh_idle.hkx` at `frame` 0.5, plus a lightning `light` |
| Megara | wizard: staff planted, healing light in her palm | `female/mt_idle.hkx` (vanilla, in the BSA), left arm from `OpenAnimationReplacer/Dynamic Random Spell Idle/Base/mlh_idle.hkx`, plus `plant` and `light` |
| Lucien | scholar: fist to his chin, sword at his hip | his own idle `DynamicAnimationReplacer/_CustomConditions/777311/mt_idle.hkx` frame 1, both arms and the neck from Arm Movement Animations' "thinker study" (`OpenAnimationReplacer/AMA/90studyO/_variants_offsetarmscrossed/Mstudy.hkx`, frame 0.35) as `parts` |
| Inigo | bow held ready, in Leather Scout armor the user chose (he has no outfit: `add`) | his own `DynamicAnimationReplacer/Inigo.esp/00000D62/bow_idleheld.hkx` frame 1 (Axarien's), legs from Lucien's standing `mt_idle.hkx` (frame 1), `spread` 6. The stance turns the whole body 72°, chest to his right |
| Remiel | arms folded, head turned (picked from a sheet of 5: examine, thinker, hand on hip, folded, dagger drawn) | none of her own: `female/mt_idle.hkx` frame 1, both arms and the neck from Arm Movement Animations' `AMA/03crossedO/_variants_offsetarmscrossed/longtfoldedF.hkx` (frame 0.5) as `parts`. Other idle packs to try: NPC Animation Remix (`OpenAnimationReplacer/NPCAR/`, whole-body: `442idexam`, `203hhthinker`), the AMA folders (offsets: use as `parts`) |
| Serana | arms folded (picked from a sheet of 5) | her own `DynamicAnimationReplacer/_CustomConditions/20210930/dlc01/rf_guarded_idler.hkx` (Serana Fixed Crossed Arms) at 0.5, with standing `legs` `female/mt_idle.hkx` frame 1, `spread` 4: the idle twists her hips against her chest and the robe's skirt panel shears off the bodice |
| Gore | greatsword resting on his shoulder (picked from a sheet of 5: his combat stance, shoulder, Smooth Moveset low guard and non-combat, Vigilant Blademaster) | his own `OpenAnimationReplacer/OAR Gore Animation Folder/Gore Greatsword/2hm_idle.hkx` at `frame` 0.5: the idle swings the sword up onto his shoulder halfway through |
| Othriel | spellsword: sword low, frost raised in her left hand, in her Rimeweld armor (`outfit`; picked from a sheet of 5) | none of her own: Shale's `KatanaAnims/S 1hm spell idle/mlh_idle.hkx` at `frame` 0.5, plus a frost `light` `[0.4, 0.72, 1]` |
| Taliesin | hands clasped in front, formal, dagger sheathed (picked from a sheet of 5: dagger low, dagger and spell, arms folded, clasped, mage hands) | none of his own: Lucien's standing `mt_idle.hkx` frame 1, both arms and the neck from `AMA/144priestO/_variants_offsetarmscrossed/longformalM.hkx` (frame 0.5) as `parts`. A dagger combat idle crouches deep and stretches long robes: give it standing `legs` |
| The Welkynar Knight (Nirenoore) | shield raised in guard, hammer low, in her Welkynar Hussar outfit (`outfit` `ksws04Outfit`; picked from a sheet of 5) | none of her own: Smooth Moveset's `Smooth Moveset - Mace Shield/Mace Shield Combat idle Loop/1hm_idle.hkx` at `frame` 0.5 |

A combat idle (`1hm_idle`) is a natural standing pose with the weapon out. The vanilla followers (housecarls, mercenaries, the rest) each have the combat idle for what they carry, from Smooth Moveset - OAR (`OpenAnimationReplacer/Smooth Moveset - 1hm/1hm Combat idle Loop/1hm_idle.hkx` and its siblings for axes, maces, shields, two-handers, bows, daggers, at frame 0.5) or LoreRim's NPC moveset (`OpenAnimationReplacer/ERmoveset/<weapon>/1hm_idle.hkx`, frame 1), mages Dynamic Random Spell Idle's `Base/mlh_idle.hkx` with a `light`. When the blade points at the camera and vanishes, view from their left (`[-0.3, 1, 0.08]`). **Check that the files differ** (`md5sum`): Katana's mod uses one `1hm_idle` for all three companions and every "special", "looking" and "weapon check" idle, so they all render the same stance. Other stances for any follower: the list's movesets (`SpellSword Moveset`, `Smooth Moveset - OAR`, `LoreRim - MCO Animations`), found by name with `find . -iname 1hm_idle.hkx` under the mods folder; render a sheet of candidates (temporary entries in `followers.json`) and let the user pick. A draw's last frame is the full draw. With nothing of their own, vanilla ones are in the BSAs (`meshes\actors\character\animations\1hm_idle.hkx`, `female\mt_idle.hkx`).

## 3. Add them to `tools/armor-renders/followers.json`

```json
{ "id": "auri", "name": "Auri", "npc": "018Auri", "weapon": "REQ_Weapon_Bone_Bow", "arrow": "018BoneArrow",
  "anim": "meshes/.../bow_drawheavy.hkx", "legs": "meshes/.../female/mt_idle.hkx", "legsFrame": 1, "spread": 6,
  "view": [0.9, 0.4, 0.08] }
```

| Field | What it does |
| --- | --- |
| `npc` | NPC editor ID |
| `anim`, `frame` | the pose: a `.hkx` under Data, and its frame: a number, a fraction (0.5 = halfway, for long idles that move), default the last |
| `weapon` | WEAP held: on the WEAPON node, or the SHIELD node (left hand) for a bow or crossbow |
| `weaponLeft` | a second one-handed WEAP in the left hand (dual wielding), hung on the SHIELD node as the game does. Frea: `RPC_Artifact_Regnving` + `weaponLeft` `RPC_Artifact_Snaerving` in Smooth Moveset's `Dual Wield Axe Mace/DWA Combat idle Loop/dw1hm1hmidle.hkx`; both axes point at the camera from the front, so view from the side (`[0.9, 0.6, 0.08]`) |
| `arrow` | AMMO nocked: its projectile model on the WEAPON node, the bowstring pulled to its nock |
| `sheathed` | WEAP list carried: each on its kind's sheath node (`WeaponBow` across the back, `WeaponSword` at the hip...), placed off the body, never a hand; a `<model>Sheath.nif` next to the model (New Legion's Imperial Sword) is its scabbard, hung on the same node |
| `legs`, `legsFrame`, `spread` | hips and legs from another animation, turned to face the same way; `spread` degrees each leg turns out at the hip |
| `hairTint` | scales the hair colour baked into the head (default 1) |
| `view` | direction to the camera, `[x, y, z]`: the figure faces +Y, its right is +X |
| `parts` | `[{ "anim", "frame"?, "root": "NPC Clavicle.L" }]`: that bone and everything under it posed as in another animation, relative to its parent (Megara's left arm from a spell idle). Bone names are Blender's: `NPC Clavicle.L`, `NPC UpperArm.R` |
| `upright` | 0-1: how much of the upper body's forward lean to take out, turning the spine at its base so the neck comes back over the waist (arms, head and weapons follow). For a combat or draw upper body on standing `legs`, which reads as stooping: Auri 1, Rayya 0.6 (at 1 her head tipped back to look up) |
| `plant` | `{ "at": [x, y], "grip": z, "swing"? }`: the held weapon stood upright as a staff, its foot on the floor: the right hand at `at` and height `grip`, the forearm level and the wrist straight (the forearm rolls until the grip stands up), the fingers closed round it. `swing` then turns the whole arm out from the shoulder that many degrees (staff further from the face, wrist unchanged). Megara: `[13, 20]`, 84, swing 8 |
| `weaponModel` | another model for the held weapon (a Data path): to compare an earlier plugin's version. Megara's Staff of Adrana is the Staff of Magnus in `Katana.esp`, a plain staff in LoreRim's Katana patch, and the Dragon Priest staff in `Synthesis - Gameplay Overwrite.esp`, which wins; the user chose what the game shows |
| `light` | `{ "hand": "L", "at"?: [x, y, z], "colour"?: [r, g, b], "radius"? }`: a ball of light above that palm (a spell: the game's own hand effects are particles PyNifly can't import). With `at`, the hand is put there palm up first. `lift`: how far above the palm (default 6); `arcs`: that many jagged threads of lightning around it. Megara: `at [-15, 22, 82]`, gold `[1, 0.68, 0.22]`. Shale: his own hand, `lift` 9, blue `[0.45, 0.7, 1]`, `arcs` 10 |
| `light` as a list | one ball of light per hand: `[{ "hand": "L", ... }, { "hand": "R", ... }]`. J'zargo: fire `[1, 0.32, 0.04]` in both hands, Dynamic Random Spell Idle's `Random Idle 5/dualmagic_idle.hkx` at 0.5 |
| `reach` | degrees both upper arms swing forward at the shoulder after posing, forearms, hands and held weapon following; both turn alike, so a two-handed grip holds. Vilkas's battleaxe sat in his coat: 18 |
| `shieldOffset` | `[x, y, z]` world units the outfit's shield is moved by after it is hung (+Y towards the figure's front): Torvar's cuirass showed in front of the shield's inner rim, fixed with `[-2, 6, 0]` |
| `add` | extra ARMO editor IDs worn over the outfit (or the whole outfit, for a follower with none: Inigo). stage.mjs doesn't open a leveled list in an outfit: a follower who renders half-naked (Jenassa, Golldir, Roggi, Annekke, Faendal) has one; `add` an item from it |
| `drop` | outfit ARMO editor IDs left off: Argis's masked Reach guard helmet hid his face oddly, and the user chose him without it |
| `outfit` | an OTFT editor ID worn in place of the default outfit: Othriel starts in robes, `ksws07WaifuOutfitArmor` is her Rimeweld armor |
| `tailDroop` | degrees a beast tail is bent down along its length (default 65): physics tails (HDT) are drawn unskinned, sticking straight out |

## 4. Look from every side before choosing

```bash
node tools/armor-renders/stage.mjs --install "C:/modding/modlists/LoreRim" --sets tools/armor-renders/followers.json --only auri
node tools/armor-renders/views.mjs auri --head            # 5 sides + faces, ~25 s; Read the two sheets it prints
node tools/armor-renders/views.mjs auri --views "0.3,1,0.08 0.9,0.6,0.08"   # compare candidate cameras
```

A bow lying flat or a sword out of the hand is often only visible from the side or above (`--views "1,0,0.05 0.05,0.2,1"`). Add `-- --debug` for render.py's shape list (`WEAPONSHAPE`, `HAIRTINT`, `SIZE`, `STRING pulled`).

Choosing the camera: the face, the outfit and the weapon should all read. What the user picked: Auri `[0.9, 0.4, 0.08]` (side-on archer, outfit front-on, face in profile along the arrow), Katana `[0.3, 1, 0.08]` (from the front, a little to her left), Shale `[-0.85, 0.8, 0.08]` (from his left: his face, and his broad blade seen slimmer; from his right the blade is edge-on but his face turns away), Megara `[0, 1, 0.05]` (facing the camera, asked for), Lucien `[-0.45, 1, 0.08]` (from his left: the fist at his chin and the sword at his hip), Inigo `[-0.3, 1, 0.08]` (from his left: facing left on the page, opposite Auri aiming right, and his tail shows), Remiel `[0.6, 0.8, 0.08]` (from her right, where her head turns: her face and backpack; her dagger, on her left hip, is hidden), Gore `[0.3, 1, 0.08]` (from the front: his face and the sword on his shoulder), Othriel `[0.3, 1, 0.08]` (from the front: the frost in her hand), Taliesin `[-0.6, 1, 0.08]` (from his left, chosen from the sheet), the Welkynar Knight `[0.3, 1, 0.08]` (from the front: her face over the raised shield and the hammer).

Gestures and moods: Arm Movement Animations (`OpenAnimationReplacer/AMA/`) has dozens, one folder each with a `config.json` name ("thinker study", "priest or noble", "arms crossed on chest"). They are offset layers for the arms: played whole, the body leans forward with the legs behind. Take only the arms (`NPC Clavicle.L`, `NPC Clavicle.R`) and the head (`NPC Neck`) as `parts` on a standing idle. `parts` roots are Blender bone names, without the `[Tag]`.

## Creatures / pets

Non-humanoid pets (dogs, wolves, a mudcrab, a spider) go in `tools/armor-renders/pets.json`, rendered with `--sets tools/armor-renders/pets.json --out followers`. An entry is `{ "id", "name", "npc", "anim", "frame": 1, "view": [-0.6, 1, 0.3] }`; optional `"outfit": false` (leave out the default outfit: Arachnia's is a spit effect), `add`, `animSkeleton` and `skinTolerance` (README, Creatures). stage.mjs sees a creature by its race's skeleton (not under `actors\character\`) and stages its skin's body models and its outfit (with the addons' `MO2S` coat textures; skin on slots the outfit covers is left out, as in game), its skeleton and the Havok `skeleton.hkx` beside it (else the animation's creature's); no head or weapon. A creature's animations are under `meshes\actors\<creature>\animations\` (the folder of its skeleton; `find-anims.mjs` is for humanoid NPCs): the base game's are in `Skyrim - Animations.bsa` (idles are named `mt_idle`, `mainidle`, `idle_*`), loose replacers are found with `find "C:/modding/modlists/LoreRim/mods" -ipath "*actors/<creature>/animations*" -iname "*idle*.hkx"`, and `node tools/query/winner.mjs <path>` says which copy wins. What worked (all frame 1):

| Pet | NPC | `anim` |
| --- | --- | --- |
| Armored Mudcrab | `ccBGSSSE010_PetDwarvenMudcrab` | `meshes/actors/mudcrab/animations/mainidle.hkx` |
| Nix-Hound, Bone Wolf (dog skeleton) | `ccBGSSSE035_PetNixHound`, `ccBGSSSE036_EncBoneWolf` | `meshes/actors/canine/animations/mt_idle.hkx` |
| Sweet Roll (fox, wolf skeleton) | `ccVSVSSE002_Fox` | `meshes/actors/canine/animations/mt_idle_wolf.hkx` |
| Hilda (goat), Thistle (hare), Skritch (skeever) | `ccVSVSSE002_Goat`, `_Rabbit`, `_Skeever` | `meshes/actors/<goat, ambient/hare, skeever>/animations/mt_idle.hkx` |
| Arachnia (frostbite spider, `outfit` false) | `ccVSVSSE002_Spider` | `meshes/actors/frostbitespider/animations/mainidle.hkx` |
| Pelagius, Potema (Elytra nymphs, spider skeleton; their outfit is the pet body) | `EC_SS_ElytraNymphMania_PET`, `EC_SS_ElytraNymphDementia_PET` | same spider `mainidle.hkx` |
| Shroom Beetle (red, Skinwalker's skeleton, `skinTolerance` 6) | `EncShroomBeetleRedPet` | same spider `mainidle.hkx` |
| Zeus (Mihail's house cat, skeever behavior; `view` [-1, 0.45, 0.2]: from the front his body hides behind his chest) | `ZeusTheCat` | `meshes/actors/skeever/animations/mt_idle.hkx` |
| Faelor (Wyrmstooth wolf), Al (VIGILANT's Varla hound) | `WTFaelor`, `zzzCHHoundCompanion` | `mt_idle_wolf.hkx`, `mt_idle.hkx` (canine) |
| Snippy (Viriya's mudcrab, the small one) | `ccBGSSSE001_MudcrabViriyaPetSmall` | mudcrab `mainidle.hkx` |

The race picks the skeleton (`ANAM`) and the behavior project (`Actors\Canine\DogProject.hkx` or `WolfProject.hkx`); look at it before picking a canine idle. Sweet Roll is white because the list's fox replacer (The Sweetest Roll) paints it so, not a missing texture. Black flaps at a snout are alpha-tested whiskers drawn opaque (already handled for creatures in `render.py`); an `UNSKINNED` creature shape is left in its rest pose.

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
| A beast race's body a different colour and pattern from the face | The body, hands and feet are the human meshes, naming the human textures; the game swaps in the race's skin texture set (the skin addon's `NAM0`/`NAM1`) | Already handled: stage.mjs reads the skin addons' texture sets (`skinTextures`: body, hands, feet), render.py puts them on every skin-shaded shape (`SKINTEXTURE` in `--debug`). Derkeethus |
| Hair a flat, neon orange shell with no strands | A bright hair texture (Salt and Wind) times a strong tint saturates (Calder) | `hairTint` 0.3-0.4 brings back the strands and the record's colour |
| Hair a bright orange or peach where the record says a dark colour (Ysolda's Auburn, Elisif's Chestnut), or black hair grey-brown (Camilla) | The tint on a light hair texture. Compare with the NPC's HCLF colour (CLFM CNAM) | `hairTint` 0.22 (Ysolda), 0.4 (Camilla, Elisif); sample the rendered hair against the record |
| Hair too light (black hair grey-brown) | Studio light on the game's tint strength | `hairTint: 0.5` (Katana). Don't change `TINT_SCALE` for all: it would darken Auri's copper red. Check with `views.mjs --head` |
| Weapon floats off the hand after `legs` | Weapon node placed in absolute space | Already handled: placed off the nearest hand (or its parent node) |
| Two animations, one timeline | Each import moves the scene frame | Already handled: `import_animation` freezes the pose and drops the action |
| A sharp bend at the wrist holding a staff | The hand set to the grip and the arm solved to reach it | Already handled: `plant_staff` keeps the wrist straight and rolls the forearm instead |
| Fingers torn into spikes on a `parts` limb | The main animation's bone offsets applied to the part's bones | Already handled: part bones chain from their own parents only |
| Upper body leaning forward, legs trailing behind | An arms-only offset idle (Arm Movement Animations) played as the whole pose | A standing idle as `anim`, the offset idle's arms and neck as `parts` |
| No hands, sleeves ending in empty cuffs | The race's naked hands weren't added | Already handled: the skin step reads `BODT` as well as `BOD2`, and an addon's additional races |
| No hands, though the outfit's record covers Body+Hands (Elisif's gown) | The piece has a second addon for its hands (its own `femalehands` nif); only the first addon was staged, and the record's hands slot kept the skin's hands off | Already handled: stage.mjs wears every addon of a piece that fits the race and covers slots the first doesn't |
| Arms and hands greyer or darker than the face, or mottled and puffy, with `SKINMATCH` reporting a good match (Camilla's folded arms, Ysolda's hands on her hips) | Skin's normal maps are model-space (`_msn`): the normals of the rest pose, which Blender doesn't turn with the bones, so a raised or turned limb is lit as if it hung at the side | Already handled: on a posed figure render.py lights the body and hands from their own surface (`FLATNORMAL` in `--debug`); the head keeps its map |
| A woman's hands too big for her wrists and face (Ysolda, Camilla) | LoreRim's skeletons by race (Racial Body Morphs) scale the female `NPC Hand` nodes to 0.85, and the shoulders and spine by a few percent; PyNifly's import drops node scale | Already handled: `apply_node_scales` in `pose.py` scales the posed bones as the skeleton nif does (`NODESCALE` in `--debug`). Pictures rendered before this have the larger hands until they are rendered again |
| A bare blade at the hip, or the sword out of its scabbard | Scabbard shapes hidden, or the `Sheath.nif` used alone | Already handled: sheathed weapons keep `Scb` shapes, and `<model>Sheath.nif` hangs with the weapon |
| A sheathed sword up by the face | The hip node placed off a hand that rests on the hilt in the idle, then raised by a `part` | Already handled: sheathed nodes are placed off their parent only |
| Palm faces down after `light.at` | The palm direction's sign for that hand | `palm_frame` in `pose.py` (fixed for the left hand; check the right with `--no-light` and a side view) |
| A gauntlet floating beside the body, or its fingers splayed off the grip | The piece's own hand bones sit a few units off the skeleton's (Jordis's and Iona's: 4.5), so its skin misses the mesh at rest; drawn unposed it stays where the arms were | Already handled: a posed character's arm pieces keep their skin (`KEPTSKIN` in `--debug`, up to `POSED_ARM_TOLERANCE`), and `copy_pose` puts any bone more than `OFF_SKELETON` (1 unit) off onto the skeleton's, as the game skins on the skeleton. Moving the mesh to fit its skin instead (rebinding) splays the fingers |
| Torso sunk into the legs, head too big | Smooth Moveset's one-handed combat crouch, in bulky armor (Lydia, Gregor, Rayya) | An upright idle: LoreRim's `ERmoveset/Swords/1hm_idle.hkx` frame 1, the vanilla `1hm_idle.hkx`, or standing `legs`; vary them between followers of one section |
| A skirt swung out sideways, off the hips | An SMP skirt's own bones (`Skirt 3_00`...) are rigid children of the pelvis; a cocked hip swings them out | Already handled: `hang_upright` in `pose.py` carries skirt, cape and cloak bones with only the pelvis's turn about the vertical. If the panel still shears off the bodice, the idle twists the hips: standing `legs` |
| Hair through a hood or helmet (Marith's hood, the Vigilant helmets) | The FaceGen head's hair was always drawn | Already handled: a worn addon on slot 30 or 31 makes stage.mjs list the NPC's hair head parts (`hideHair`, printed as "hair hidden under the headgear") and render.py drops those shapes (`HIDEHAIR` in `--debug`). The Saints & Seducers knight helmets cover only slot 30 |
| Arms and hands near-white or grey against the face, no `SKINMATCH` line in `--debug` | The face's tint map wasn't found: a face mod's nif names an unshipped tint (Sapphire, Cicero, Onmund) | Already handled: `face_tint_path` falls back to `textures\\…\\facetint\\<plugin>\\<id>.dds`. `--debug` prints `SKINMATCH none: …` with the reason when it still can't match |
| A Khajiit's arms washed out to white | The neck was covered and the fallback sampled the tail's fur shells; or a skin texture missing from the list crashed it | Already handled: the fallback leaves out tails and image-less skins, and the gain is kept between 0.5 and 2 |
| Head off to one side of the chest, the cuirass not following the body | The cuirass is drawn `UNSKINNED` (its skin is too far off the skeleton: Gunmar's horned hide, 26 units), so it stays at rest while the spine bends with the idle. Raising `skinTolerance` to keep the skin stretches it over the face | Keep the body near rest: a standing idle as `anim`, the arms from the wanted idle as `parts` (Gunmar: Lucien's `mt_idle.hkx` with the arms of Smooth Moveset's axe non-combat idle) |
| A pinched, tiny waist, the coat kinked where torso meets hips | A lively animation (Cicero's dance) bends and twists the spine hard against the pelvis; `upright` turns the spine further and makes it worse | A standing idle as `anim`, the animation's hips and legs as `legs` and its arms and neck as `parts` (Cicero: Lucien's `mt_idle.hkx`, `special_cicerodance1.hkx` at 0.75 for the rest) |
| The light washes the arm white, or looks like a solid cream ball | Halo too big or too strong; one colour for core and halo | Core nearly white, halo saturated and fading (`hand_light`); `--no-light` renders without it to judge the hand |

## 5. Render and put it on the page

```bash
npm run render:armor -- --install "C:/modding/modlists/LoreRim" --sets tools/armor-renders/followers.json --out followers --only auri
```

Output: `public/img/guides/followers/<id>.webp`, 678px tall, trimmed. The Followers page is a card browser, `content/guides/followers.json` (profile cards; README.md, "Followers", lists the rows). Make the follower's first row `{ "c": "figure", "src": "img/guides/followers/<id>.webp", "alt": "<Name>, in their own gear" }` in place of their `img` screenshot row, and `git rm` the old promo picture. Fill in the rest of their card the way Katana's and Auri's are: stats, weapons, spells and skills from the records (the NPC's ACBS level, class skill weights, PRKR perks, SPLO spells), quests from the mod's QUST journal text and objectives, where to find them from `npc.mjs --places`. Don't state what the evidence doesn't show, and tell the user which lines are inferred.

## Finish

- Show the user the picture (dark background preview) before it goes on the page; poses are a matter of taste.
- The check-site skill with `--pages /guides/world/followers/ --shots`; look at both widths.
- Commit the `.webp`, `followers.json` and page change together. `.stage/` is scratch.
- For a second look at a batch, the **render-reviewer** agent covers follower renders too.
