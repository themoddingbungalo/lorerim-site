# LoreRim website

The website for [LoreRim](https://lorerim.com), a Wabbajack modlist for Skyrim Anniversary Edition. A static React site, styled after the Norden UI used in the list, and deployed to GitHub Pages.

## Editing content

You do not need to know React to change what the site says.

| What                          | Where                  | Format           |
| ----------------------------- | ---------------------- | ---------------- |
| The ReadMe / install guide    | `content/readme.md`    | Markdown         |
| Support pages (FAQs etc.)     | `content/support/*.md` | Markdown         |
| Guides                        | `content/guides/*.md`  | Markdown         |
| Main Quests, Factions, Quest Expansions, Creation Club, New Lands, New Quests, Starting a new game, Dolls, Standing Stones, Armor, Player Homes, Followers and Expanded Followers guides | `content/guides/main-quests.json`, `factions.json`, `quest-expansions.json`, `creation-club.json`, `new-lands.json`, `new-quests.json`, `starting-a-new-game.json`, `dolls.json`, `standing-stones.json`, `armor.json`, `player-homes.json`, `followers.json`, `expanded-followers.json` | JSON |
| Races, Deities, Birthsigns, Traits, Perks, Destiny, Supernatural, Food | `content/game/` | Imported from the list; not edited by hand |
| Home page text                | `src/content/home.js`  | Plain text in JS |
| Links (Discord, nav, socials) | `src/config.js`        | JS               |
| Images                        | `public/img/`          | WebP             |

### The ReadMe (`content/readme.md`)

This is ordinary Markdown. Edit it on GitHub or in any editor, commit, and the site rebuilds itself.

- The first `# ` line is the page title, and the paragraph under it is the intro shown in the page header.
- `## ` and `### ` headings appear in the Contents sidebar automatically. Keep the headings on one page different from each other (two "Notes" headings would share one link). Links to a heading use its text in lowercase with dashes, e.g. `[Updating](#updating-the-modlist)`.
- A numbered list (`1.`, `2.`, …) becomes a panel of numbered steps.
- A quote block (`> text`) becomes a callout. Start it with a bold word on its own line for a warning:

  ```markdown
  > **WARNING**
  >
  > Do not verify your game files.
  ```

- A YouTube link on a line of its own becomes an embedded video:

  ```markdown
  https://www.youtube.com/watch?v=nApuOZWp12c
  ```

- Tables, **bold**, `code` and links work as usual.
- A link or image path that starts with `/` points inside this site, e.g. `[FAQs](/support/faqs/)` or `![Steam menu](/img/support/steam-manage.webp)` (a file in `public/img/support/`).
- Pictures must be files in this site, not addresses on another site: the published pages only load pictures, scripts and fonts from the site itself (plus YouTube for videos), so an outside picture would not show. Links to other sites work as usual.
- A picture with the title `"figure"`, e.g. `![Auri](/img/guides/followers/auri.webp "figure")`, is a render on a transparent background (from `tools/armor-renders/`): it is shown whole and without a frame, instead of cropped to fill the width.
- Two or more pictures on one line, with nothing else on it, become a **gallery**: a row of thumbnails that open full screen when clicked. Each picture needs a small thumbnail next to it, `name-sm.webp`; `webp.py --gallery` makes both (see the add-guide skill), and `check:content` reports a missing one.

  ```markdown
  ![Breezehome, picture 1](/img/guides/homes/breezehome-1.webp) ![Breezehome, picture 2](/img/guides/homes/breezehome-2.webp)
  ```

### Support pages (`content/support/`)

One Markdown file per page, with everything above plus one extra:

- A `#### ` heading starts a **fold-out entry**: the heading is the row you click, and everything up to the next heading (or a `---` line) is what opens. This is how each FAQ and known issue is written:

  ```markdown
  #### How do I make potions?

  You need empty bottles. You can find them, buy them, or get them back from using potions.
  ```

  Each entry can be linked to directly, e.g. `/support/faqs/#how-do-i-make-potions`.

To **add a support page**: create `content/support/<id>.md`, add it to the list in `src/support/docs.js` (title, description, icon, and `search: true` if it should have a search box over its fold-outs), then run `npm run gen:pages` and `npm run gen:og`, and commit the new `support/<id>/index.html` and `public/img/og/support-<id>.jpg` with it.

### Guides (`content/guides/`)

Guides work like support pages: one Markdown file each, with `#### ` headings as entries. Guide pages have no sidebar and no search box of their own: "On this page" is a bar along the top, the other guides are in the nav's Guides menu, and the nav search covers every guide. They are listed and grouped (Character, World, Quests) in `src/guides/docs.js`, where each guide can also set:

- `open: true` to show the entries open as a grid of cards instead of fold-outs (Traits, Birthsigns),
- `image: true` if it has a hub card picture at `public/img/guides/card-<id>.webp` (otherwise give it an `icon`).

To **add a guide**: create `content/guides/<id>.md`, add it to a group in `src/guides/docs.js`, run `npm run gen:pages` and `npm run gen:og`, and commit the new `guides/<group>/<id>/index.html` and its picture in `public/img/og/` with it.

A guide's address is `/guides/<group>/<id>/`, the same scheme as the old Google Sites page, e.g. `/guides/character/race/`. Where the old address used a different name than the file, the entry sets `slug` (Races is `slug: 'race'`, Deities is `slug: 'deity'`, its id is still `blessings`). Avoid changing a slug once it is live: links to the old address would stop working, unless a redirect page is left there, as `public/guides/character/divine/` does for the Deities guide's old address (and `public/home/` for the old home page). Each group also has its own page, `/guides/character/` etc.

**Dolls** is a card browser fed by `content/guides/dolls.json` (**Standing Stones** works the same way, from `standing-stones.json`). The file has an `intro`, a `legend`, and `categories`, each holding `items` with a `name`, an optional `badge` and `rows`. A row's `c` says what kind of line it is (`bonus`, `where`, `gate`); copy an existing entry to add one. (Food used to work the same way; it is now imported, see below.) `**bold**` and `*italic*` work inside the text.

**Starting a new game** is a card browser too, from `content/guides/starting-a-new-game.json`: one card per start on the dragon's list, grouped by kind (Town and road, Into danger, Locked up...). Each card has a `desc` row, a `where` row (one place) or a `places` row (a fold-out list), a `kv` row (`You get`, `From`: the mod) and sometimes a `note`; a `badge` marks a start that is hard at level 1. The file also has `lead` and `after`: ordinary Markdown shown above and below the cards (numbered steps, callouts, `##` headings that join the bar of links). Any card guide can use them.

**Skills & Levelling** is a card browser too, from `content/guides/skills-and-levelling.json`, split into three parts (`paths`) chosen from a night sky like the skills menu (`"pathStyle": "sky"`: each path is a constellation, its `stars` as `[x, y]` points in a 160 by 120 box and its `links` as pairs of star numbers): How levelling works, Where XP comes from (with the kills' bestiary), and Training. A path can carry Markdown of its own, `lead` above its sections and `after` below them, shown only while it is chosen; its headings join the bar of links, and a link to one of them opens its part. The first two are only Markdown (`categories` empty); Training shows the skill cards with the training notes after them. The Markdown explains how Experience and Static Skill Leveling Rewritten work in LoreRim, with the XP tables. The numbers come from the list's settings: `skse/plugins/experience.ini` and `MCM/Settings/StaticSkillLeveling.ini` in the "LoreRim - MCM and INI Settings" mod, and the game settings (`fXPLevelUpBase` and `fXPLevelUpMult`, `iAVDhmsLevelUp`, `iTrainingNumAllowedPerLevel`). Recheck them after a list update. The cards are one per skill, grouped like the Perks trees. Each card has a `tags` row (trainers and skill books), a `trainers` row (each trainer as `{ "name", "max", "t" }`: the level they train to, which picks their seal (bronze 50, silver 75, gold 90), and where they are; plus `"join"` for the faction they need, if any, and `"img"`, their render, which opens full size) and a `note` linking to the skill's perk tree. Two more blocks in the file draw the page's set pieces (`src/components/Levelling.jsx`): `levelup` is the level-up screen above the lead (the three attributes and what else a level brings), and `planner` would add a skill-point planner where the lead has a line reading `{{planner}}` (built, but not on the page yet: `Planner` in `Levelling.jsx` takes `points`, `perSkill`, `costs`, `cap`, `skillStart`, `maxLevel` and `groups`, and reads race bonuses from `content/game/races.json`). A `{{bestiary}}` line (in Where XP comes from, under Kills) places the kill XP tiers (`bestiary`: each tier's XP and its creatures, with pictures from The Dragonborn's Bestiary in `public/img/guides/bestiary/`, taken from the list's bestiary archives).

The trainers' renders are made like the followers' (the render-follower skill), from `tools/armor-renders/trainers.json`, into `public/img/guides/trainers/`: `npm run render:armor -- --install "C:\modding\modlists\LoreRim" --sets tools/armor-renders/trainers.json --out trainers`. Trainers who are also followers (Vilkas, Aela, Faralda...) use their follower render instead. A trainer is an NPC whose class teaches the skill and who is in a `JobTrainer…` faction, or one of the Dawnguard and Volkihar trainers.

Above the cards is **Find your start**, a picker with three questions (where you wake up, how hard a start, something to build your story on), from the `quiz` part of the file. Each card has a `fit` with its answer to each question, e.g. `"fit": { "where": "wilds", "trouble": "calm", "tie": "faith" }`; a value must be one of the question's option `v`s. A new start needs a `fit`, or the picker leaves it out. The starts that fit every answer show under the questions; if none does, the closest do. "Surprise me" picks one at random.

**Main Quests** is drawn as timelines, from `content/guides/main-quests.json` (`"timeline": true`; `src/components/Timeline.jsx`). It is laid out like the Quest Expansions journal (`"picker": "journal"`): the questlines (`lines`) are listed on the left, and choosing one shows it on the right, first how it starts (its `start.reqs`, shown as chips: levels, quests to finish, and a line of `start.t`), then a track of its quests in order (`steps`, each with the vanilla `quest` name). A step can have `mods`: what a mod changes at that point, each with an `id` (its link), a `name`, a `tag` (`choice`, `new`, `change`, `harder`, `skip`, `help`, `side` or `unlock`; the label shown is in `TAGS` in Timeline.jsx), a one-line `sum` and a `body` in Markdown that folds out. A step can also have a `note`, `skipped` (the quest no longer happens: crossed out, with the reason) or `side: true` (not part of the line: "Any time you are a vampire"). To add a mod, put it under the quest where it changes things. `#<id>` in the address opens it.

**Factions** works the same way, from `content/guides/factions.json`, with one questline per faction (the Companions, the College, the Thieves Guild, the Dark Brotherhood, the Bards College, the Civil War), and a few extras a line can have: a `blurb` under its title; `gates`, a strip of what holds you back between quests (`items`: `{ "t": "Proving Honor" }` for a quest or a treasure, `{ "gate": "5 jobs" }` for what it takes to get there, and a `note`); `rank` on a step, the Faction Ranks rank that quest earns, shown beside it; and `ranks`, the guild's five ranks (`items`: each `name` and the `quest` that earns it, from the Faction Ranks mod), its `gear` and its `boon` and a `note`, drawn after the line: the ranks as buttons, and a table of what each piece does worn alone and at the chosen rank with the full set. A piece is `{ "piece": "Armor", "t": "Melee attacks do {0}% more damage", "v": [[15, 5]] }`: `{0}` is filled from the first `[base, step]` (an optional third number caps it), as base worn alone and base + rank × step at a rank, which is how the Faction Ranks plugin builds its enchantments; a piece whose effect isn't a number has `rank` (text) instead of `v`. `ranks.figures` (`[{ src, alt, caption }]`) are pictures of the gear as worn, shown beside the table; the look doesn't change with rank. The Companions, Thieves Guild and Dark Brotherhood armor reuse the Armor guide's Wolf, Thieves Guild and Shrouded renders (same meshes); the College robes and the Dark Brotherhood robes are rendered from `tools/armor-renders/faction-gear.json` with `npm run render:armor -- --install ... --sets tools/armor-renders/faction-gear.json --out factions` (into `public/img/guides/factions/`). `"picker": "banners"` shows the factions as banners hanging from a rail instead of cards: each line's `banner` is its picture (two side by side for the Civil War), in `public/img/guides/factions/banner-*.webp`, cut from the banner textures LoreRim hangs in game, and `bannerCredit` names where they come from; the chosen faction's way to join shows beneath. `ranksAbout` (Markdown) explains Faction Ranks at the top of each guild's ranks section. `"toc": "lines"` makes the bar of links under the title list just the factions.

**Quest Expansions** is drawn as a quest journal, laid out like Norden UI's Quest Journal Overhaul patch, from `content/guides/quest-expansions.json` (`"journal": true`). The list of quests is on the left, under its `groups` (each with an `id`, a `title`, an `icon` from `src/components/Icons.jsx` and a `blurb`, shown as "About …" on its quests); the chosen quest's page is on the right, and the address follows it (`#the-cursed-tribe`). A quest is `{ "id", "name" (the journal title), "mod", "place", "hold" ("Skyrim" when it can be anywhere), "sum", "start", "steps", "stepsTitle", "more": [{ "h", "t" }] }`, all text in Markdown. `sum` and `start` are always shown; `steps` (ticked off as you read, cleared on reload) and the `more` sections (choices, endings, rewards, LoreRim changes; one whose heading starts with "Warning" is drawn in gold) stay hidden until the reader asks for spoilers. Optional: `"level": 20`, the level the quest opens at (the level bar under the list dims the quests above it); `"kind": "new"`, the mod adds a whole new quest (a "!" in the list); `"minor": true`, a one-line tweak, hidden by Hide minor. The file's `spoilers` line sits above the journal and `levels` folds out under it.

**Creation Club** is a journal too, from `content/guides/creation-club.json`, with a **board** above it: every Creation in the load order as a tile, filtered by what LoreRim does to it. `board.statuses` are the filters (`id`, `label` and a line `t` explaining it: overhauled, removed (gone or replaced by another mod), moved (the quest is gone but its item is still in the game, held by an NPC or placed as loot), integrated, home, changed, unchanged), and each tile in `board.items` is `{ "id", "name", "kind", "status", "t" }`, plus `"entry"` (the id of a journal entry; its Read more opens it) or `"home"` (a link to its Player Homes card), and `plugins` (the Creation's files, for reference). The journal's groups are Removed or moved, Saints & Seducers, and Overhauls and changes. Extra journal settings it uses: `listTitle` ("Creations" instead of "Quests"), `journalTitle` (the heading over the journal), `"levelBar": false`, and `startTitle` on an entry ("Where it is now" instead of "How to start"). The Creation homes are described in Player Homes, not here.

**New Lands** is an atlas, from `content/guides/new-lands.json` (`"atlas": true`). At the top, a Skyrim map with one pin per land where the journey there begins; a pin's Open button shows that land (the address follows: `#wyrmstooth`), and the bar of links under the page title lists the gateway map and the chosen land's own sections. Each land is `{ "id", "title", "mod", "image", "sum", "map" (the id of its paper map), "start": { "reqs": [chips], "t" }, "gateway": { "name", "t", "at": [x, y], "map" }, "starts": [{ "id", "name", "map", "at": [x, y], "how", "quests": [quest ids] }], "unplaced": [{ "quest", "why" }], "journal": { "groups" }, "body" }` (Markdown in `sum`, `start.t`, `gateway.t`). Under its map, a land's quests are shown in the same journal as Quest Expansions: `journal.groups` are its groups of quests, written as described there (ids start with the land's id, so they are unique on the page). Under the journal, `rewards` is the land's loot as an inventory, filtered by type: each `{ "name", "type" (Weapon, Armour, Jewellery, Spell, Shout, Mask, Home, Follower...), "t", "quest" (the id of the journal quest that gives it, linked), "href" (a page on the site, e.g. a Player Homes card) }`. Then `changes`, what LoreRim does to the land, as a changelog: each `{ "op": "+" (added), "-" (removed) or "~" (changed), "tag" (Start, Balance, Difficulty, Content, Shortcuts, Travel, Visual...), "mod", "t" }`. A tip that belongs to one quest goes in that quest, as a `more` section whose heading starts with "Warning:". `body` is the Markdown shown last: the general tips and things to know. The land's map shows only where its quests start: each of `starts` is a pin, on the land's own map or on another (`map`: Skyrim when a quest starts there), listing the quests that begin there, linked into the journal; with pins on more than one map, tabs switch between them (each map's `label`). `unplaced` names the quests with no fixed start and why (they continue from the quest before, start anywhere, or weren't traced), listed under the map. `maps` lists the paper map pictures as Player Homes does (`id`, `src`, `small`, `w`, `h`, `alt`, `credit`); they are the Flat World Map Framework paper maps LoreRim uses in game, in `public/img/guides/maps/`. Pin positions (`at`, in percent from the top-left of the picture) were worked out from the game, where each quest giver stands (or their building's door), through each map mod's own mesh; ask Claude to place a new one. The Forgotten City has no paper map, so it is in New Quests.

**New Quests** is a journal too, from `content/guides/new-quests.json`, grouped by kind (questlines, Daedric quests and dungeons, activities, small quests); each mod is one entry, with its screenshot (`image`). Above the journal, `startMap` (`title`, `hint`, `maps`: Skyrim and Solstheim) shows a pin where each quest starts: `at`, `map` and `startPlace` (one line: who or what starts it) on the quest, and `extra` (`[{ name, at, map }]`) for activities with many places, such as Ascend's peaks, which are hidden until the reader switches them on (the switch is labelled `extraLabel`); a pin's button opens the quest. Then `filter` (`title`, `t`): the reader sets their level and ticks what they have done, and the quests they can't start yet are dimmed. A quest's `level` is a hard minimum, `needs` the quests or steps it requires (`["Chasing Echoes"]`; every distinct one becomes a button), and `rec` the author's suggested level (shown, but not filtered).

**Standing Stones** and **Player Homes** open on a **map** on desktop and on the cards on phones, with a switch between the two (the reader's choice is remembered). The `maps` list at the top of the file names each picture (in `public/img/guides/maps/`: the paper maps LoreRim uses in game) with its size and credit line, and `mapHint` is the line shown before a pin is chosen. On the map, the bar of links under the page title lists the maps (Player Homes: Skyrim, Solstheim, Wyrmstooth), or is hidden when there is only one; on the cards it lists the sections as usual. Each card has `"at": [x, y]`, its place on the picture in percent from the top-left corner, and `"map": "solstheim"` when it is not on the first map. Cards closer than about 1% share one pin (the three Guardian Stones). Labels that would cover each other are hidden and show when the pin is hovered or chosen. The positions were worked out from the game (each stone, each home's front door), so they only need changing if something moves or a map picture changes; ask Claude to place a new home. Any card guide can get a map the same way.

**Armor** works the same way, from `content/guides/armor.json`. Each card has a `figure` row (the picture of the set as worn), a `text` row (what the trait does) and a `note` row (the flavour line under it). The pictures in `public/img/guides/armor/` are rendered from the list itself, not screenshots. To redo them after a release, or to add a set, see `tools/armor-renders/README.md`:

```bash
npm run render:armor -- --install "C:\modding\modlists\LoreRim"   # needs Blender and the PyNifly add-on
```

**Player Homes** is a card browser too, from `content/guides/player-homes.json`. Each home has a `photos` row (its pictures: the first is shown large, and all open full screen; each needs its `-sm.webp` thumbnail, from `webp.py --gallery`), a `tags` row (`Get`: Buy, Build, Quest, Earn (bought, but only after requirements beyond the base game) or Free, in gold; `From`: Vanilla, Hearthfire, Creation Club, New, or Modded for a base-game place a mod turned into a home), a `where` row, a `text` row (how to get it in one sentence), a `gate` row (what is needed first, the requirements separated by " · "), a `kv` row (`Price`, and `From`: who sells it) and, for homes that take more than buying, a `how` row: a fold-out "How to get it" with numbered `steps` and, under `k` ("In LoreRim"), bullet `items` on what LoreRim changes. A `how` row with only `items` folds out under its `t`. The sections are the holds, from Whiterun to Solstheim and Wyrmstooth; to move a home, move its card to another section.

Followers are split over two guides. **Followers** (`content/guides/followers.json`) lists every follower as a small card. **Expanded Followers** (`content/guides/expanded-followers.json`) holds full profiles of the followers with the most to them: the modded followers, and vanilla followers whose expansions give them quests of their own, as a custom follower has (so far only Serana). A follower with a profile also has a small card in Followers, whose `text` ends with a link to it, `[Full profile](/guides/world/expanded-followers/#<id>)` (links work in any card text).

Expanded Followers is laid out like a bestiary, because `expanded-followers.json` has `"codex": true` (`src/components/Codex.jsx`, styled in `src/styles/codex.css`; take it out to get ordinary profile cards back). At the top, **The company** draws who has conversations with whom: the followers who talk across mods on a ring, the others they talk to around it, a group that only talks among itself (Katana's three) apart at the top left, and those who talk to no one at the bottom left; on phones it is a list. Under it, a strip of portraits picks a follower, and their codex page opens: a two-page spread, with their picture, tags, story and where to find them on the left, and on the right a key of their stats, the questlines they comment on (a diamond lit for a few lines, two for many, three for a great deal; open one for its quests), who they talk with and about, and the places they react to. Below the spread are their notes (`fx`) and their quests as a journal, where the bold part of a quest's text (what it leads to) is hidden until clicked. `#<id>` in the address picks a page. The round portraits are crops of the renders, made by `py -3 scripts/follower-heads.py` (into `public/img/guides/followers/heads/`; rerun it after a new render, and add `--sheet <png>` to check the crops). The follower list is one section, Serana first, then the modded followers, in the order of the strip. A profile has, in this order:

- a `figure` row (their render, from `tools/armor-renders/`; see the render-follower skill), or an `img` row (a screenshot) until they have one;
- a `tags` row: `Role` in gold (Archer, Healer), then anything worth a glance (Human-voiced, Romance);
- a `text` row (who they are) and a `where` row (where to find them, or how they're unlocked);
- a `figures` row: short stats side by side (Level, Armor, Essential);
- a `kv` row: longer facts, one per line (Weapons, Spells, Best skills, Birthsign);
- an `fx` row: what they do for you, one line each;
- a `traits` row: their quests, each a fold-out (`name` and `t`), in the order you play them.

Each profile also has a `dialogue` field, which feeds The company and the right-hand page. It is **generated**: `node tools/query/dialogue.mjs` reads the followers' mods from the LoreRim install and writes it, leaving everything else in the file alone. It holds how many voiced lines they have (`lines`), who they have conversations with (`banter`: other followers from the Followers guide, with the number of scenes), one-sided lines (`remarks`: `"dir": "by"` for their lines to or about someone, `"about"` for someone's lines about them, such as Follower Dialogue Expansion's Aela on Inigo), the quests they comment on, grouped by questline and counted in lines (`quests`), and the places they react to (`places`). Rerun it after a LoreRim update (`--dry-run` prints it without writing), and don't edit `dialogue` by hand. How it decides who speaks a line and what counts as banter is at the top of the script.

Leave out any row that has nothing in it. A section's `blurb` holds what is true of all its followers (Dawnguard and Dragonborn). What Katana's three share is a **Katana's Company.** text row on Katana's profile.

The **Pets** section has no `"profile"`: it is an ordinary grid of small cards (`"align": 2` lines up their pictures and tags). A pet's card has just a `figure` row (its render: see "Creatures / pets" in the render-follower skill), a `tags` row (`From`: Creation Club or the mod), a `text` row and a `where` row (where to find it, and its price if you buy it).

The Followers page is laid out like the game's inventory menu, because `followers.json` has `"roster": "followers"` (take it out to get ordinary cards back). Above the list are a filter box and a class dropdown, with toggles under them (Vanilla, Can marry, Has quests, Expanded dialogue, Essential). Below them, a list of names down the left, by section or sorted A–Z or by level, and the chosen follower in a panel beside it: their render large, then the rest of their card. The `paths` list at the end of `followers.json` names the `categories` (section ids) of each kind of follower, in the order they appear in the file; the Vanilla toggle shows the sections of the `vanilla` path, the faction sections marked `"vanilla": true` (the base game's and the DLCs' factions: the Companions, the College, the Dawnguard, Clan Volkihar, the Dark Brotherhood, the Thieves Guild and the Bards College), and the pets whose `From` is Vanilla, Dawnguard, Dragonborn or Hearthfire. A follower a mod adds to one of those factions has `"vanilla": false` (the Alik'r Desert Initiates, Fish-Smell). A new section must be in one of the paths, or `npm run check:content` reports it. Everything the list and the filters show comes from the `tags` row: the class dropdown sorts the `Role` tag into Warrior, Archer, Mage, Spellsword and Stealth (a new role that should count as one of them goes in `CLASSES` in `src/components/Roster.jsx`; any other role is Other, no role at all a Pet), and the level shown is the first number of `Level` ("10+" for one who levels with you). `#<id>` in the address picks a follower. A `[Full profile](...)` link in a follower's text is shown as a button at the foot of their panel.

The vanilla followers (base game and DLCs; faction members such as the Companions are under Factions) are grouped by how you get them: Dawnguard and Dragonborn (Serana and Frea), Housecarls, Mercenaries for Hire, Orc Strongholds, Daedric Quest, Earn Their Loyalty and New Followers (people the base game never let follow you, such as Ysolda, made followers by Follower Dialogue Expansion). The vanilla dogs are in Pets, with a render and `From`: Vanilla. Every section there, Modded Followers included, uses small cards, like the pets (`"align": 2`): a `figure` row (their render, in their default gear, holding their own weapon in a combat idle), a `tags` row (`Role` in gold, then `From` for a DLC, `Level`: "Level 24", or "Levels with you, 4–40" for one whose level follows yours, then `Can marry`, `Essential`), a `text` row (how to recruit them) and a `where` row. A follower whose dialogue a mod expands also has `Dialogue`: Expanded dialogue in its tags and, last, a fold-out (`"c": "traits"`) named after the mod and its number of new lines, with what the mod adds. The fold-out goes just before the `where` row, which is the card's last: the `where` row gets a grid track of its own and the fold-out sits at the foot of the track above, so both line up across a row whatever the length of the text. Stats come from the game data (`node tools/query/npc.mjs`), not the mods' pages.

**Factions** holds the followers who come with a guild or order, one section per faction: the Companions, the College of Winterhold, the Dawnguard, Clan Volkihar, the Dark Brotherhood, the Penitus Oculatus, the Thieves Guild, the Bards College, and the orders that mods add (the Blades of Hammerfell, Meridia's Order, the Vigilants of Stendarr, with Tyranus from House of Horrors - Quest Expansion and two from Stendarr Rising; the Tribunal Temple). Their cards are small cards like the vanilla followers', each with a `figure` row (a render, in the follower's own gear and weapon; one Dark Brotherhood initiate stands for each initiate card). A section's `blurb` says what the faction's followers share, which mod adds the faction if it isn't vanilla, and how its members are recruited.

### Game data guides (`content/game/`)

Eight guides are not written by hand: **Races, Deities, Birthsigns, Traits, Perks, Destiny, Supernatural** and **Food** are built from data read straight out of a LoreRim install, so they say what the game says. The LoreRim version that data comes from is shown next to the logo in the nav, on every page.

The Supernatural page opens on three picture cards (Vampire Lord, Werewolf, Lich); choosing one shows its sections. Until a card has a picture it shows an icon. To add the pictures, save them as `public/img/guides/supernatural-vampire-lord.webp`, `supernatural-werewolf.webp` and `supernatural-lich.webp`, and add `img: 'img/guides/supernatural-<id>.webp'` to each card in the `paths` list in `src/guides/game.js`. `npm run check:content` reports a picture that is named there but missing.

The Food page uses the same inventory-style layout as Followers (`roster: 'food'`, set in `src/guides/game.js`): no group switch (the list is headed by the sections), a filter box, and chips for what a dish does (Health, Magicka, Stamina, Carry weight, Armor, Weapon damage, each resistance, Waterbreathing, Warmth, Heatable). The chips are read from the wording of each dish's effects; a new kind of effect needs a line in `EFFECTS` in `src/components/Roster.jsx`. The number at the end of a line in the list is the hunger the dish restores.

To update them after a new LoreRim release, on a computer that has the list installed:

```bash
npm run import:lorerim -- --install "D:\Wabbajack\Modlists\Lorerim" --dry-run   # shows what would change
npm run import:lorerim -- --install "D:\Wabbajack\Modlists\Lorerim"             # updates content/game/
```

Use the folder that contains `ModOrganizer.exe`. It reads about 3,500 plugins and takes about three minutes. Then run `npm run check:content`, look at the guides with `npm run dev`, and commit the changed files in `content/game/`. The deploy does the rest.

- Do not edit the files in `content/game/` by hand: the next import overwrites most of it. If a guide says something wrong, the game data (or the importer) is what needs fixing. `tools/import/README.md` lists the few things an import keeps.
- The title and one-line intro of each of these guides are in `src/guides/docs.js`. What each page shows from the data is decided in `src/guides/game.js`.
- The importer was written by Warren Atchison for the Lorerim GigaPlanner Plus (MIT licence) and lives in `tools/import/`.

## Running it locally

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev      # dev server with live reload
npm run build    # production build into dist/
npm run preview  # serve the built dist/
npm run gen:pages  # rewrite every page's HTML file (home, ReadMe, support, guides) from the template in scripts/gen-pages.mjs
npm run gen:og     # redraw every page's link preview picture (public/img/og/); needs Chrome
npm run check:content  # find broken links, duplicate headings and missing images in content/
npm run check:site     # open every page in Chrome at phone and desktop size and report errors (run build first)
npm run import:lorerim -- --install "<path>"  # refresh content/game/ from a LoreRim install (see above)
npm run test:import    # the importer's own tests
npm run render:armor -- --install "<path>"   # re-render the Armor guide's pictures (see tools/armor-renders/)
```

`check:content` also runs on every deploy. If it finds a mistake (say, a link to a heading that was renamed), the deploy stops and the GitHub Actions log names the file and line to fix.

## Deploying

The site lives in [themoddingbungalo/lorerim-site](https://github.com/themoddingbungalo/lorerim-site) and is served at https://lorerim.com/. `www.lorerim.com` and the old `themoddingbungalo.github.io/lorerim-site/` address redirect there; the old Google Site is still up at https://v4.lorerim.com/. `.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages on every push to `main` (Pages is set to **Source: GitHub Actions**).

The workflow passes the Pages base path to the build, so the site works both at `https://<user>.github.io/<repo>/` and on a custom domain. `public/CNAME` holds `lorerim.com`. Because the site is deployed by a GitHub Actions workflow, GitHub reads the custom domain from **Settings → Pages → Custom domain**, not from this file, and it is set there. The DNS is at Cloudflare, every record **DNS only** (grey cloud): with Cloudflare's proxy on, GitHub can't check the domain or renew its HTTPS certificate. The records:

| Host  | Type  | Value |
| ----- | ----- | ----- |
| `@`   | A     | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
| `@`   | AAAA  | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
| `www` | CNAME | `themoddingbungalo.github.io` |
| `v4`  | CNAME | `ghs.googlehosted.com` (the old Google Site; it needs the `google-site-verification` TXT record too) |
| `_github-pages-challenge-themoddingbungalo` | TXT | the domain verification value from the organization's Pages settings |

GitHub redirects `www.lorerim.com` to `lorerim.com`, and **Enforce HTTPS** is on. Don't add a Cloudflare redirect between `lorerim.com` and `www`: it would fight GitHub's and loop.

## How it is put together

React 19 + Vite, plain CSS, no router. Each page is its own HTML entry:

| URL        | HTML                | Entry script     | Page component         |
| ---------- | ------------------- | ---------------- | ---------------------- |
| `/`        | `index.html` (generated)        | `src/main.jsx`   | `src/pages/Home.jsx`   |
| `/read-me/` | `read-me/index.html` (generated) | `src/readme.jsx` | `src/pages/Readme.jsx` |
| `/support/` | `support/index.html` (generated) | `src/support.jsx` | `src/pages/Support.jsx` (the hub) |
| `/support/<id>/` | `support/<id>/index.html` (generated) | `src/support.jsx` | `src/pages/Support.jsx` (one page) |

| `/guides/` | `guides/index.html` (generated) | `src/guides.jsx` | `src/pages/Guides.jsx` (the hub) |
| `/guides/<group>/` | `guides/<group>/index.html` (generated) | `src/guides.jsx` | `src/pages/Guides.jsx` (one group) |
| `/guides/<group>/<slug>/` | `guides/<group>/<slug>/index.html` (generated) | `src/guides.jsx` | `src/pages/Guides.jsx` (one guide) |
| a game data guide, e.g. `/guides/character/perks/` | the same (generated) | `src/game/<id>.jsx` | `src/pages/Guides.jsx` (one guide) |

The ReadMe and every support and guide page share one layout, `src/pages/Doc.jsx`, and one Markdown renderer, `src/components/Md.jsx`.

The generated HTML files all come from one template in `scripts/gen-pages.mjs`. Each guide's HTML file names that guide's own content file, so a guide page downloads only its own content: this is why `npm run gen:pages` must be run after adding or renaming a guide. The list of pages, with each one's title and description (what search engines and link previews show), is in `scripts/pages.mjs`: the home page, ReadMe and hubs are written out there, and the support and guide pages come from their `docs.js` lists.

**Link previews.** A link to any page pasted into Discord, Reddit, X or Facebook shows a large picture: the page's background picture with the LoreRim wordmark, the page's name and its description. These pictures are files in `public/img/og/`, one per page, drawn by `npm run gen:og` (it needs Chrome installed) from the same list. Run it after adding a page or changing a page's title, description or picture, and commit the pictures; `npm run check:content` warns about a page that has none. The preview title is `share` in `scripts/pages.mjs` (just the page's name; the site name "LoreRim" is shown above it), the small gold line is `kicker`, and the picture is `bg` (for a guide, its hub card picture). Chat apps keep a link's preview for a while, so a changed picture may take a day or so to show up there.

To add a page, add it to `scripts/pages.mjs` and run `npm run gen:pages` and `npm run gen:og`, create `src/<name>.jsx` (three lines: see `src/readme.jsx`), then register the HTML file in `vite.config.js`.

- **Links and asset paths** must go through `url()` from `src/config.js` (or `import.meta.env.BASE_URL`), never a hard-coded `/path`, so they survive the GitHub Pages base path.
- **Styles** are in `src/styles/`: `base.css` holds the design tokens and shared pieces, `home.css`, `doc.css` (Markdown pages), `support.css` and `guides.css` the pages.
- **Motion**: `src/components/Reveal.jsx` has the scroll reveals (`Reveal`, `Rise`, `Count`); `src/lib/scroll.js` is the one shared scroll listener behind the parallax and the pinned hero. Between pages the nav stays put and only the content fades: a cross-page view transition set up by the inline `<style>` in each HTML file (which also paints the dark background before the stylesheet arrives), with `src/lib/transition.js` as the fallback for browsers without it. Everything respects the reduced-motion system setting.
- **The 3D mark** in the hero is built in code (`src/components/heroScene.js`, three.js) from the same stroke list as the flat SVG logo (`src/components/emblemShape.js`), so there is no model file. It loads after first paint; without WebGL the SVG stays.

### Brand

The look follows Norden UI by Nithog: flat panels, 1px hairline borders, a muted monochrome palette and the Jost typeface (bundled through `@fontsource-variable/jost`).

| Token      | Value     | Use                         |
| ---------- | --------- | --------------------------- |
| `--bg`     | `#131315` | Page ground                 |
| `--panel`  | `#1B1B1E` | Panels and lists            |
| `--lift`   | `#26262A` | Hover and selected rows     |
| `--text`   | `#EBEBEB` | Headings and emphasis       |
| `--dim`    | `#C3C6C9` | Body text                   |
| `--muted`  | `#808080` | Secondary text              |
| `--accent` | `#76858D` | Norden's blue-grey accent   |
| `--gold`   | `#FFCC99` | The one warm note; warnings |
