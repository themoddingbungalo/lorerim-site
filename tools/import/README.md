# LoreRim data import

Reads the plugins of a local LoreRim install and rewrites the game data in [`content/game/`](../../content/game/), which the Races, Blessings, Birthsigns, Traits, Perks and Supernatural guides are built from.

This code comes from [Lorerim GigaPlanner Plus](https://github.com/watchis/Lorerim-GigaPlannerPlus) by Warren Atchison (MIT, see [`LICENSE`](LICENSE)), where it fed the build planner. It is used here unchanged apart from where it writes its output. It is not part of the deployed site.

## Running it

```bash
npm run import:lorerim -- --install "D:\Wabbajack\Modlists\Lorerim" --dry-run   # show what would change
npm run import:lorerim -- --install "D:\Wabbajack\Modlists\Lorerim"             # write content/game/
```

The install folder is the one that contains `ModOrganizer.exe`. A full load order is about 3,500 plugins; expect around a minute. Afterwards, read the diff of `content/game/`, run `npm run check:content` and `npm run build`, look at the guides in `npm run dev`, and commit.

| Flag | What it does |
| --- | --- |
| `--install`, `-i <path>` | LoreRim install root. Required. |
| `--dry-run` | Print a diff without writing anything. |
| `--only <domains>` | Comma-separated: `perks`, `traits`, `races`, `birthsigns`, `deities`, `supernatural`, `manifest`. |
| `--rescan-plugins` | Reclassify every plugin, ignoring the skip cache in `tools/import/cache/`. |
| `--plugin-limit <n>` | Scan only the first N plugins (debugging). |

## What it reads

1. The active MO2 profile (`modlist.txt`, `loadorder.txt`). Each plugin is read from the winning mod folder; when a record appears in several plugins, the last in the load order wins.
2. Plugins with no perks, spells, races, messages, quests, actor values, form lists or magic effects are noted in `tools/import/cache/` and skipped on later runs.

| Game source | Output in `content/game/` |
| --- | --- |
| Skill menu perk trees (`AVIF`), `PERK` records and their conditions | `perks/*.json`, `perk-player-level-reqs.json` |
| Subclasses of Skyrim `DAR_Perk*` and its Custom Skills config | `perks/destiny.json` |
| Growl / Sacrilege / lich perk menus | `perks/werewolf.json`, `vampire.json`, `lich.json` |
| Biggie Traits `Traits_AbilityList` | `traits.json` |
| Playable `RACE` records and their abilities | `races.json`, `race-effects.json` |
| Big Tweaks birthsign abilities and messages | `birthsigns.json` |
| Wintersun altar and worship text | `deities.json` |
| Requiem vampire / werewolf abilities, Classical Lichdom messages | `supernatural.json` |
| The installed Wabbajack list's version | `manifest.json` → `version` (shown on each guide) |

## What it keeps from the existing files

Most of each file is rebuilt from the plugins on every run. A few things are carried over from what is already in `content/game/`, so do not delete those files before importing:

- Each perk's place in its tree diagram (`position`, `grid`) and its id. New perks get a place from the prerequisite graph.
- Which perks cost no perk point (`costsPerkPoint: false`).
- Hand-written wording in `supernatural.json`: stage and form descriptions, `bonusDetails`, and the names of racial bonuses.
- Deity shrine locations, which come from [`lib/deity-faith-blessing-reference.csv`](lib/deity-faith-blessing-reference.csv) and not from the game.
- `skills.json` and `manifest.json` apart from `version` are never rewritten.

The `effects` arrays in the files were used by the planner's stat calculator. The site does not read them; they are left in so that a re-import gives a clean diff.

[`planner/`](planner/) holds two planner files the perk importer still reads (`extension-bindings.json`, `character-options.json`). Nothing on the site uses them.

## Tests

```bash
npm run test:import
```

Runs the `*.test.mjs` files next to the parsers in `lib/` and `importers/` with Node's test runner. To look inside a single plugin while debugging: `node tools/import/probe-esp.mjs "<path to .esp>" [RECORD_TYPE]`.
