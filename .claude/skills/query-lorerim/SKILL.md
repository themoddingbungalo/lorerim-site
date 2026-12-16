---
name: query-lorerim
description: Answer questions about what is actually in the installed LoreRim modlist by reading its plugins, mod folders and BSAs: find armor/weapons/items/any record by name, editor ID or keyword; list every unique armor; find which mod or archive a mesh or texture comes from, and copy it out. Use when asked "what armors/items/sets are in LoreRim", "find every X", "which mod changes Y", "what's the editor ID / form ID of Z", or before writing guide content or sets.json entries that name game records.
---

# Query the LoreRim install

The install is `C:\modding\modlists\LoreRim` (MO2, profile "Ultra"; about 3,500 plugins and 4,000 mods). The tools read it directly and take `--install <path>` or `$LORERIM_INSTALL` if it moves. Reading every record of a few types across the whole load order takes seconds.

## Tools

```bash
node tools/query/find.mjs <pattern> [<pattern> ...]          # armor by editor ID or name (regex, any match)
node tools/query/find.mjs --kw <keyword pattern>             # ... or by keyword, printing keywords
node tools/query/find.mjs --type WEAP,MISC <pattern> --json  # other record types; JSON lines
node tools/query/find.mjs --all <pattern>                    # include non-playable and REQ_Ench_/Ench* copies
node tools/query/unique-armor.mjs [--json <out>] [--clothing] [--jewelry]   # every unique armor, as sets + singles
node tools/query/winner.mjs <data path> [...] [--copy <dir>] # which mod/BSA a file comes from; copy it out
node tools/query/npc.mjs <EDID or name> [--places]           # an NPC: race, outfit, weapons/ammo carried, FaceGen head; --places: the cells they're placed in
node tools/query/dialogue.mjs [--dry-run] [--verbose]       # the Expanded Followers' dialogue: lines, banter, remarks, quests and places they comment on; writes `dialogue` into expanded-followers.json. --pairs: every pair of followers with scenes or lines together, by plugin
```

In Git Bash, prefix commands whose arguments start with `/` with `MSYS_NO_PATHCONV=1`. Data paths are relative to `Data`, e.g. `meshes/armor/ebony/m/cuirass_1.nif`.

`dialogue.mjs` reads dialogue (DIAL/INFO), quests (QUST, with their aliases) and scenes (SCEN) from the followers' plugins with its own reader, which keeps each INFO's topic (the group it sits in), and reads the string tables (`strings/<plugin>_english.strings` / `.ilstrings`, through the armor tools' `Vfs`) for localized plugins, so vanilla quest and NPC names and Othriel's lines resolve. In a SCEN, PNAM inside an action is a package; the scene's quest is the last PNAM. A follower to add goes in its `FOLLOWERS` (NPC identities, and the plugins that are their mod).

For something they don't cover, write a short script on `tools/query/lib.mjs` (`install`, `records(inst, types)`, `name`, `keywords`, `slots`, `armorType`, `ref`) rather than reading plugins by hand. It sits on the importer's reader (`tools/import/lib/raw-records.mjs`): records come back as `{ type, edid, identity, plugin, flags, subs }`, and the last plugin to touch a record wins, as in the game.

## What the data looks like (learned the hard way)

- **Identities**, not raw form IDs: `skyrim.esm|13961` (defining plugin, lower case, base ID in hex without padding). Resolve form IDs found inside a record with `ref(record, data, offset)`.
- **Requiem renames vanilla editor IDs.** `ArmorEbonyCuirass` is `REQ_Heavy_Ebony_Body` in the winning record. Its pattern is `REQ_<Heavy|Light|Cloth>_<Material>_<Body|Head|Hands|Feet|Shield|Buckler>`, with `_Body_<Variant>` for colour variants (`REQ_Light_Vampire_Body_Red`). Look things up by name or keyword, not by the vanilla editor ID. To find a vanilla record, use its identity (`skyrim.esm|1392a`).
- Other prefixes: `REQ_Ench_*` / `Ench*` are generated enchanted copies (skip them); `REQ_NP_*` are non-playable NPC copies; `REQ_NULL_*` are records Requiem took over (often CC armor, e.g. `REQ_NULL_ccBGSSSE056_ArmorBladesCuirass` is Silver armor); `REQ_Var_*` are named variants (Deathbrand, Old Gods); `REQ_Artifact_*` are uniques.
- **Materials are keywords**: `REQ_ArmorSet_<Material>`. The material a trait names isn't always the armor's name. *Quicksilver* is the Nordic armor (`REQ_ArmorSet_Quicksilver`), and Elven Gilded was folded into Elven (`REQ_Light_Elven_Body_Pauldrons`).
- **Uniques**: Requiem marks them `REQ_Artifact_*`, with the `REQ_Tempering_LegendaryBlacksmithing` keyword, or `DaedricArtifact`. Mod and CC uniques usually have a fixed enchantment and no forge recipe instead. `unique-armor.mjs` combines those signals. Its output is a rule, not a curated list: read it, and say which entries are borderline (faction gear made playable, follower outfits, leveled copies).
- **Dragon priest masks and the Masque of Clavicus Vile are clothing** in Requiem (no armor weight). Filter by artifact marker, not by armor type, or they vanish.
- **Names**: `FULL` is plain text in LoreRim's patch plugins. A plugin with the localized flag stores string-table IDs instead, and `name()` returns "" for those. The winning record is almost always a non-localized LoreRim merge (`LoreRim - Armor Merges.esp`).
- **Biped slots** (BOD2): helmets are often `Hair+Circlet` without `Head`. Treat Head/Hair/Circlet together.
- **File priority**: loose files beat archives. Among loose files the **top** of `profiles/Ultra/modlist.txt` wins (separators and DLCs are at the bottom). The comment in `tools/import/lib/lorerim-install.mjs` says the opposite; it only matters for same-named plugins. Archives load in plugin order, the base game's `Skyrim - *.bsa` first. Those load by name from wherever MO2 puts them: LoreRim's vanilla textures (`Skyrim - Textures0-8.bsa`) are in the mod "Cleaned Skyrim SE Textures", not in Stock Game. Until the resolver handled that, every vanilla texture no mod replaces looked missing. `tools/armor-renders/lib/vfs.mjs` implements this and `lib/bsa.mjs` reads SSE (LZ4) and LE (zlib) BSAs.

## Reporting

Give the user names as the game shows them, grouped the way a player thinks (sets, then single pieces by slot), with counts. Say how the list was made, which rule decided what's in it, and which entries are borderline. Keep editor IDs and plugins in a file (`--json`) or a collapsed section, unless they asked for them. Never edit anything in the install: these tools only read it.
