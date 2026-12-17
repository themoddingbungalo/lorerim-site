# LoreRim data import

Reads the plugins of a local LoreRim install and rewrites the game data in [`content/game/`](../../content/game/), which the Races, Deities, Birthsigns, Traits, Perks, Destiny, Supernatural and Food guides are built from.

This code comes from [Lorerim GigaPlanner Plus](https://github.com/watchis/Lorerim-GigaPlannerPlus) by Warren Atchison (MIT, see [`LICENSE`](LICENSE)), where it fed the build planner. It is used here unchanged apart from where it writes its output, plus a `food` domain written for this site. It is not part of the deployed site.

## Running it

```bash
npm run import:lorerim -- --install "D:\Wabbajack\Modlists\Lorerim" --dry-run   # show what would change
npm run import:lorerim -- --install "D:\Wabbajack\Modlists\Lorerim"             # write content/game/
```

The install folder is the one that contains `ModOrganizer.exe`. A full load order is about 3,500 plugins; expect about three minutes. Afterwards, read the diff of `content/game/`, run `npm run check:content` and `npm run build`, look at the guides in `npm run dev`, and commit.

| Flag | What it does |
| --- | --- |
| `--install`, `-i <path>` | LoreRim install root. Required. |
| `--dry-run` | Print a diff without writing anything. |
| `--only <domains>` | Comma-separated: `perks`, `traits`, `races`, `birthsigns`, `deities`, `supernatural`, `food`, `manifest`. |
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
| Sacrilege vampire stages, abilities and ranks; Requiem werewolf abilities; Classical Lichdom messages | `supernatural.json` |
| Cooking recipes (`COBJ`) at a cooking pot, campfire, oven or butter churn, and the food items they make (`ALCH`) | `food.json` |
| The installed Wabbajack list's version | `manifest.json` → `version` (shown in the site nav) |

### Vampirism

LoreRim's vampires are EnaiSiaion's **Sacrilege**, which runs the player's vampire quest (`PlayerVampireQuest`). When Sacrilege wins that quest, `lib/vampirism-sacrilege.mjs` reads the whole load order (as Food does) and writes `vampirism.framework: "sacrilege"` with, per hunger stage (Sated, Hungry, Famished, Blood Starved): frost resistance, fire weakness, the sunlight penalty and the blood power it unlocks; the abilities every stage has (`always`, each a gain or a cost); and the ranks of age. Sacrilege's records are found by their identity in its own plugin, because Requiem and Big Tweaks rename some (`REQ_Vampire_Weakness_Stage*`), and read from the winning override. Values written from Sacrilege's rank globals are the first rank's, and marked `scalesWithRank`.

Requiem's own vampire stage spells (`REQ_Vampire_Strength0*`) are still in the files but nothing applies them. Without Sacrilege, the stages come from the Requiem stage spells merged with the existing file, as before.

### Food

`lib/food.mjs` reads the whole load order with its own reader (`lib/raw-records.mjs`), since recipes often sit in plugins the main scan skips; that takes about a second. For each food a cooking station makes, it writes the ingredients and stations of every recipe, and:

- **hunger**: Survival Mode's `Survival_HungerRestore<Size>Amount` global for the size of the dish's Restore Hunger effect;
- **stamina**: the Nutrition effect, restored out of combat;
- **cold** and **warmth**: the magnitudes (and warmth's duration) of Survival Mode's food effects;
- **heated**: a recipe that turns the dish plus Troll Fat into another food is its heated form, with its own cold, warmth and, if they differ, effects;
- **strength** of a drink: its Alcohol effect's magnitude ÷ 40, and the Inebriation effect as its penalty;
- **effects**: every other visible effect, written from the magic effect's own description with the numbers filled in; effects that only work with a trait (`Traits_<Name>…`) are listed under that trait.

Dishes that several mods add under one name with the same effects are merged, with each ingredient list as a recipe. Hunger values that the player changes in the Survival Control Panel menu are not known here; the guide shows the list's defaults.

## What it keeps from the existing files

Most of each file is rebuilt from the plugins on every run. A few things are carried over from what is already in `content/game/`, so do not delete those files before importing:

- Each perk's place in its tree diagram (`position`, `grid`) and its id. New perks get a place from the prerequisite graph.
- Which perks cost no perk point (`costsPerkPoint: false`).
- Hand-written wording in `supernatural.json`: werewolf and lich form descriptions, `bonusDetails`, and the names of racial bonuses. (Vampire stages are rebuilt from Sacrilege, when it runs them.)
- Deity shrine locations (`shrineLocations` in `deities.json`), which are not in the game data: edit them there by hand. Who may follow a deity (`race`) and whose starting deity it is (`starting`) are also kept from the file where the game's messages do not say.
- `skills.json` and `manifest.json` apart from `version` are never rewritten.
- `food.json` keeps nothing: it is rebuilt from the plugins every time.

The `effects` arrays in the files were used by the planner's stat calculator. The site does not read them; they are left in so that a re-import gives a clean diff.

[`planner/`](planner/) holds two planner files the perk importer still reads (`extension-bindings.json`, `character-options.json`). Nothing on the site uses them.

## Tests

```bash
npm run test:import
```

Runs the `*.test.mjs` files next to the parsers in `lib/` and `importers/` with Node's test runner. To look inside a single plugin while debugging: `node tools/import/probe-esp.mjs "<path to .esp>" [RECORD_TYPE]`.
