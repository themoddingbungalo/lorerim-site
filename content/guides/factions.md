# Factions

Factions have been improved upon for more immersion. You must earn your place amongst these groups and work your way up the ranks with each choice having rewards and consequences.

## Guild ranks and guild gear

### Faction Ranks

A small SKSE mod that gives each of the four big guilds (Companions, College of Winterhold, Thieves Guild, Dark Brotherhood) five ranks, shown in the Stats menu. You gain ranks by doing the guild's questline; rank 5 comes with finishing it.

**How it works**: the guild's own clothing is re-enchanted. Each piece has a modest effect on its own (about what a novice enchanter could make). If you wear **all four pieces** of a guild's set, every piece gets stronger with each guild rank, and at rank 5 the set is slightly stronger than a master enchanter's work. A full set also gives a set bonus ("boon").

**Companions** (the armor is in Jorrvaskr, next to Kodlak's room; it belongs to the Companions, but you may take it once you've joined):
- Armor: melee attacks do 15% more damage (+5% per rank with the full set).
- Boots: +40 Stamina (+10 per rank).
- Gauntlets: +10% critical chance (+3% per rank).
- Helmet: bows do 15% more damage (+5% per rank).
- Companion's Boon: after killing an enemy without sneaking, your next attack does +10% damage.

**College of Winterhold** (the mod calls it the Mages Guild):
- Robes: Magicka regenerates 50% faster (+10% per rank).
- Gloves: Novice spells are 15% stronger or last longer; with the full set the bonus extends to higher spell levels as you rank up.
- Hood: +30 Magicka (+10 per rank).
- Boots: 5% chance to absorb hostile spells (+3% per rank).
- Mages Guild's Boon: after killing an enemy, your next spell is 10% stronger or lasts longer.

**Thieves Guild**:
- Armor: +20 carry weight (+15 per rank).
- Boots: 20% less fall damage and 10% faster movement (each rank: a further 20% less fall damage and +2% speed).
- Gloves: pickpocketing an enemy lowers their poison resistance by 30% (+10% per rank).
- Hood: 5% better prices (+3% per rank).
- Thieves Guild's Boon: each pickpocket raises your damage by 2%, up to 10%; resets after your next attack.

**Dark Brotherhood**:
- Robes: Destruction spells cost 10% less and are 10% stronger (+5% per rank).
- Armor: Destruction spells cost 10% less (+5% per rank).
- Boots: 15% less movement noise (+7% per rank).
- Handwraps / gauntlets: one-handed sneak attacks do 25% more damage (+15% per rank).
- Cowl: bows do 10% more damage (+5% per rank).
- Hood: sneaking is 10% better (+5% per rank).
- Dark Brotherhood's Boon: after killing an enemy while sneaking, your next attack does +10% damage.

**Tips**: the Shrouded handwraps and boots start *weaker* than in vanilla (where they were overpowered) and only reach their old strength (double sneak damage, silent movement) once you finish the Dark Brotherhood questline. The bonuses only scale while you wear the complete set, so mixing pieces into other armor gives you just the base effect.

## Civil War

LoreRim doesn't overhaul the Civil War questline itself. These mods change what happens around it.

### More Sensible Quartermasters

The quartermasters in the Imperial Legion and Stormcloak camps now sell their own faction's gear instead of generic blacksmith stock, and **only trade with you if you are in their faction** (otherwise they just greet you like any soldier). The iron and steel lying around the camps is swapped for gear that matches the faction (via Base Object Swapper, so it also applies to mod-added camps that are set up for it).

### Civil War F Off

Removes the peace council ("Season Unending") from the main quest. During "The Fallen", Jarl Balgruuf agrees to let you trap a dragon in Dragonsreach right away, instead of demanding a truce between the Imperials and the Stormcloaks first. "Paarthurnax" still starts, as it follows "The Fallen".

**Tips**: the mod is controlled by the global `CWFOisCivilWarFuckOff`. Setting it to 1 in the console brings back the vanilla negotiation; the author says this should work, but changing it is at your own risk.

### Civil War Champions - Reduced Cut

Removes the Creation Club quest "Battle of the Champions" (the champions' duel) but keeps its armour.

**How to start**: shortly after "Battle for Solitude" (Stormcloaks) or "Battle for Windhelm" (Imperials) begins, you get a miscellaneous quest to pick up the champion's armour from your commanding officer. If it doesn't appear, the mod's page gives `setstage cwcrquest 10`.

**Rewards**: the Imperial side gets the Imperial Dragon Armor, the Stormcloak side the Storm-Bear Armor. The other side's set is in a chest hidden in Castle Dour (Solitude) or the Palace of the Kings (Windhelm), which you can raid. The armour's stats are unchanged.

### Military Camps Begone

When you kill a military camp's commander, the camp is taken down 7 to 10 days later, instead of its soldiers staying around for good.

### After the Civil War - Siege Damage Repairs

The cities damaged in the war (Whiterun and Solitude or Windhelm) are repaired after it ends. Quest name: "Repairing the Cities".

**How to start**: two or three days after the final battle, when Ulfric or Tullius is dead, but only after you have left Solitude or Windhelm.

**Walkthrough**: for two days the Temple of the Divines in Solitude collects donations in a box. If you give nothing, the box is removed after two days. If you donate, the box stays, locked, and the gold is collected 24 hours later. The quest completes when you enter any interior after the repairs are done.

**Choices**

- No donation: repairs take about 20 to 21 days.
- 5,000 gold: 15 to 16 days.
- 10,000 gold: 10 to 11 days.
- 15,000 gold: 5 to 6 days.
- Steal the donations (there is a key to the box somewhere): you get your gold back plus other citizens' offerings, and the repairs take 30 to 31 days.

**LoreRim changes**: the patch for JK's Temple of the Divines moves the donation box to a proper place in the rebuilt temple.

## College of Winterhold

The college in the base game has one lesson and gives you one spell, and a few quests later you are Arch-Mage. In LoreRim, joining is a proper entry test, you take seven apprentice lessons (one per school of magic, plus a reading test) before the Saarthal expedition, and you can hand the Arch-Mage's chair to someone else once you've earned it.

### Improved College Entry - Questline Tweaks

Fixes and tweaks to the College's own quests, mostly First Lessons and Under Saarthal.

**How to start**: as vanilla. Go to the College bridge in Winterhold and talk to Faralda (she now greets you on the bridge, not at the gate).

**Joining (First Lessons)**:
- You can ask Faralda to join straight away, and you **choose a favored school of magic**. Your entry test depends on the school:
  - Alteration: cast Magelight.
  - Conjuration: summon a Flame Atronach.
  - Destruction: cast Firebolt.
  - Illusion: cast Fear.
  - Restoration: cast Healing Hands on Faralda.
- Faralda **does not sell you the spell** for the test. She tells you to get it from a court wizard instead. Buy it in a hold capital before you travel to Winterhold.
- You can also get in by Shouting at her, once you've finished The Way of the Voice.
- Mirabelle Ervine gives you robes that match your entry test. You can skip her tour of the grounds. Tolfdir won't start his ward lesson until you've talked to Mirabelle (tour taken or skipped).
- Lesser Ward isn't added if you already know Steadfast Ward or Greater Ward.

**Under Saarthal**: Tolfdir and the apprentices no longer stop walking to greet you; less mist in the burial shaft; Savos Aren's reward is a leveled **Staff of Turning** instead of a Staff of Magelight.

**Good Intentions**: you are fully blocked from the Arch-Mage's Quarters at the start of the quest (entering early could break the game).

**Other**:
- You **can break into the Arch-Mage's Quarters** by picking the lock or pickpocketing Savos Aren's key. This makes the Unusual Gem (Stone of Barenziah) there obtainable early.
- College lectures start at 2:00 PM more reliably, with attendees showing up early. Phinis won't lecture about the Saarthal object before you've done Under Saarthal.
- You can relight the bridge wells with Magelight.
- Fixed: Brelyna's practice spells could be absorbed and break her quest.

### College of Winterhold - Quest Expansion

Seven short apprentice quests, fully voiced with spliced vanilla lines. Each scholar gives you a spell tome, a mini-lecture and a task that uses the spell. You **must finish these before the vanilla questline continues** to Under Saarthal.

**How to start**: join the College (First Lessons). The tracking quest "College Curriculum" sends you to Tolfdir, whose lesson comes first; after that the other six can be done in any order. If you can't find a scholar, ask Tolfdir: he can mark the ones you haven't spoken to yet.

**The lessons**:
- **Rapture of the Deep** (Alteration, Tolfdir): study Waterbreathing, then talk to Arniel Gane and follow him north of the College. Cast Waterbreathing, dive into the sunken Dwemer ruins and find his crystal, then bring it to Arniel and show it to Tolfdir. *Hint from the author*: the crystal is in a brownish Dwemer chest, one of two chests underwater, in the furthest (north-ish) part of the ruins, near a half-buried broken Dwarven Centurion head.
- **A Test of Ice and Fire** (Destruction, Faralda): study Firebolt, then pass her test by killing an Ice Wraith with it. The lesson is about matching the element to the enemy.
- **Back-Stabbing Rodents** (Illusion, Drevis Neloren): study Fury, then use it on a nearby skeever den so the skeevers fight each other.
- **Enchanted To Meet You** (Enchanting, Sergius Turrianus): he's busy and in a mood; offer to help. Find an Arcane Enchanter, disenchant the old dagger he gives you, find a filled soul gem, enchant the client's sword and show it to Sergius. He then sends you to deliver it to Gretilde in Stonehills (read his note). The "client" never ordered anything: her daughter Adara sent the order to reach the College because she wants to be a mage. Talk to Adara, then her mother; her mother lets her go, and you escort Adara to the College. Faralda wants to see Adara's ability before letting her in. Then report to Sergius.
- **I Choose You, Familiar** (Conjuration, Phinis Gestor): study Conjure Familiar, follow Phinis and summon it near him. His Atronach destroys it at once; the lesson is that even a familiar has a use, as a distraction to buy time to retreat.
- **None Escape The Light** (Restoration, Colette Marence): study Turn Lesser Undead, then talk to Tolfdir. Draugr have taken over the Midden; use Turn Lesser Undead on one, deal with them, and report to Colette.
- **Reading Comprehension 101** (Urag gro-Shub): read *Olaf and the Dragon* and answer his questions. If you fail, talk him into another try and actually read the book. The lesson is about judging how reliable a source is.

**Choices**: you can decline most lessons in dialogue (Destruction, Illusion, Conjuration, Restoration, Enchanting and Urag's test each have a refusal ending, clearly marked). Scholars notice if you don't use the spell they taught you. If you already know a spell, the scholar just asks you to practise it.

**Rewards**: at least one basic spell in each school. If you complete **all seven** lessons the intended way (no skips, using each spell), you get **Apprentice's Boon**: skills improve 5% faster for 3 in-game days.

**LoreRim changes**: a patch for Stonehills (Gonz - Stonehills ReRe) is installed for the Enchanting lesson.

### College of Winterhold Quest Start Fixes

A bug fix. Containment, The Staff of Magnus, The Eye of Magnus and part 3 of Arniel's Endeavor could fail to start because they required NPCs (Arniel, Faralda) or the Winterhold location that another quest had reserved. The mod makes those requirements optional.

**If you're stuck anyway** (author's console commands): `setstage MG07 10` (Staff of Magnus won't start after Containment), `setstage MG08 10` (Eye of Magnus won't start after Staff of Magnus), `startquest MGRArniel03` (Arniel's Endeavor part 3), `startquest MG05` (Containment won't start after Revealing the Unseen). UESP also notes that Containment can fail to start while another quest points at Labyrinthian; finish those first.

### Choose Your Own Arch-Mage

Lets you step down as Arch-Mage and pick your successor.

**How to start**: become Arch-Mage (finish The Eye of Magnus). Every College member then has new dialogue about the role.

**How it works**: ask anyone, even apprentices. Some accept at once, some need convincing, some refuse outright. The new Arch-Mage wears their own Arch-Mage robes, gets the key and a new schedule; you keep your robes. Greetings about the College's story still play after you step down, and the Aftershock dialogue no longer mentions your rank.

**Warning**: this is permanent. You can't take the position back. Your choice has no effect on the story or gameplay beyond who holds the post.

## The Companions

The Companions have been tweaked with Improved Companions - Questline Tweaks, Customizable Companions Questline Progression Requirements, Proving Honor Companions Quest Progression Fix, Vilkas Spar Skip and Companions Radiant Expansion. Together they make you do more jobs between story quests, add new kinds of jobs, let you back out of becoming a werewolf without leaving Skjor and Aela stuck in the Underforge, and fix two common bugs.

### Customizable Companions Questline Progression Requirements

Sets how many radiant jobs you must do between story quests. **LoreRim's settings**:
- **3** jobs before Proving Honor (vanilla: 1),
- **5** before The Silver Hand (vanilla: 1),
- **4** before Blood's Honor (vanilla: 2).

The values are read once, when a new game starts.

### Companions Radiant Expansion

New radiant jobs from the Companions, so the extra required jobs have more variety. LoreRim uses the **Requiem version**. The jobs, from the mod's quest list:
- **Trouble in Skyrim**: clear a location of bandits, draugr, Falmer, Forsworn, giants, hagravens, spriggans, vampires or warlocks by killing its leader.
- **Animal Pelt Collection**: bring a number of a given pelt.
- **Escaped Criminal**: track down and kill an escaped criminal in a hold.
- **Rescue Mission**: rescue a kidnapped person from a lair and escort them home.
- **Family Heirloom**: recover a noble family's stolen valuable from a location.
- **Striking the Heart**: assassinate a Silver Hand lieutenant at a camp.
- **Stealing Plans** (for Aela): steal Silver Hand documents from a camp.
- **Retrieval** (for Aela): retrieve a fragment of Wuuthrad held by the Silver Hand.
- **Totems of Hircine**: Aela comes with you to fetch a Totem of Hircine from a dungeon and take it to the Underforge.
- **Dragon Seekers**: a Companion wants to kill a dragon and takes you along to its lair.
- **Purity**: a Companion wants to be cured of lycanthropy. Collect a Glenmoril Witch's head, cleanse him at the Tomb of Ysgramor as Kodlak was, and kill his wolf spirit.

### Vilkas Spar Skip

When you join, Kodlak has Vilkas test you in a sparring match in the yard, which often goes wrong (he can kill you, or treat you as using magic). With this mod you can say "So you're supposed to train me?" in the yard and he gives you the next objective without the fight.

### Improved Companions - Questline Tweaks

**Take Up Arms (joining)**: the giant attack outside Whiterun lasts longer, so you can join in. Ria won't panic during the Jorrvaskr brawl. Vilkas doesn't taunt you while training you.

**Proving Honor**: Aela can be your observer (Shield-Sibling) if she's your most frequent quest giver. The "meet me at Dustman's Cairn" option is moved below the others so you don't pick it by accident.

**The Silver Hand (werewolf)**: Skjor no longer thinks it's daytime at night and no longer makes you wait until 8 PM; Aela doesn't go to the Underforge until 6 PM. If you tell Skjor you might not want to be a werewolf, the conversation ends. If you leave the Underforge without accepting, Skjor and Aela go back to their lives during the day and return at night. Talk to Skjor in the Underforge again to say whether you're ready.

### Proving Honor Companions Quest Progression Fix

In vanilla, after you bring back the fragment of Wuuthrad, Vilkas only waits at Jorrvaskr if you came in through Whiterun's main gate or the top of the Dragonsreach stairs. Otherwise the questline could stall (Skjor ends Proving Honor but nobody has work for you). With this fix, entering Whiterun any way sets it up: Vilkas waits in front of Jorrvaskr to lead you to your initiation.

## Thieves Guild

The Thieves Guild has been tweaked with Less Tedious Thieves Guild, Don't Hate Me - Taking Care of Business and Uncanny Luck, and GG's Thieves Guild Headquarters rebuilds the Cistern as you restore the guild.

### Less Tedious Thieves Guild

Cuts the jobs needed to fully restore the guild from **125 to 25**. The Ragged Flagon's treasures and upgrades appear after:
- Jeweled Candlestick: 5 jobs (vanilla 5)
- Ornate Drinking Horn: 10 (15)
- Golden Ship Model: 11 (25)
- Golden Urn: 13 (35)
- Jeweled Goblet: 15 (45)
- Jeweled Pitcher: 17 (55)
- Jeweled Flagon: 20 (75)
- Safe: 25 (125)

The author's test was 5 jobs in each of the major holds (the city leadership quests in vanilla need 5 jobs per hold).

### Don't Hate Me - Taking Care of Business

For the guild's debt-collecting quest (Bersi, Haelga and Keerava in Riften):
- Convince **one** of the three to pay, and the other two pay as soon as you ask.
- They only make hostile remarks afterwards ("You've got some nerve showing your face") if you did the optional objectives: broke Bersi's urn, stole Haelga's statue or threatened Keerava's family in Black Marsh.

**Tip** (author's): pick on Bersi first. If you collect without the optional objectives, none of the three hold a grudge.

### Uncanny Luck

After you finish **Darkness Returns** and return the Skeleton Key, your **maximum pickpocket chance becomes 100%** (vanilla cap: 90%). LoreRim uses the permanent version: it's an ability shown as "Uncanny Luck" in your active effects, not the 8-hour Nocturnal shrine blessing. You still need the Pickpocket skill to get near the cap.

### GG's Thieves Guild Headquarters

A full rework of the Cistern under Riften (the Ragged Flagon tavern itself isn't changed). Most of it is tied to guild progress: the Cistern is **rebuilt step by step as you advance the Thieves Guild questline**, so "work hard to get the best Thieves Guild".

**What's there**, from the author's page:
- Kitchen and archery practice areas, thieves' quarters with a lounge, an office for Mercer and a room for Brynjolf.
- A warehouse for stolen goods at the Ragged Flagon entrance.
- A dedicated room for the Nightingale/Nocturnal rewards at the end of the questline.
- A reworked treasure room where the treasures appear as you earn them.
- An alchemy lab with mushroom crops.
- A taller training room with an improved lockpicking area and a training zone with traps, secret passages and hidden rewards.
- A crypt-style entrance and extended sewers, with more secrets and new entrances the author doesn't spoil.
- **Three new NPCs**: Smell-Fish (Khajiit, Speech trainer, can be a follower and spouse), Smells-like-Guar (Argonian fence, runs the warehouse) and Plants-Dream (Argonian apothecary vendor, runs the alchemy lab).

**LoreRim changes**: an updated plugin and cubemap, the Riften Docks Overhaul, USSEP and Lux patches, and the "Daedric Shrines AIO by Xtudo - GG's Thieves Guild" patch.

## Dark Brotherhood

The Dark Brotherhood has more ways in (and out), more contracts and a new storyline for those who destroy it. Innocence Lost - Quest Expansion adds new paths, both good and evil, for the first quest; Destroy The Dark Brotherhood - Quest Expansion lets you be kidnapped without killing Grelod and turns the destroy path into a full quest; ACDB and Listen add contracts; Penitus Oculatus continues the destroy path with its own storyline.

### The Innocence Lost - Quest Expansion

Adds new ways to deal with Grelod the Kind, fully voiced with spliced lines.

**How to start**: as vanilla. Hear the rumor about Aventus Aretino in Windhelm, talk to him at his house, then go to Honorhall Orphanage in Riften.

**Killing Grelod (hitman paths)**:
- Kill her the vanilla way, or:
- **Poison her wine**: listen to Grelod talk about her favorite wine to get the idea, then poison it and wait for her to drink it (custom scene).
- **Lure her to the docks**: convince her that Aventus is just outside Riften, lead her to a secluded part of the Riften docks, and push her in.
- Whichever way you kill her, tell Aventus; he rewards you with a family heirloom, and Astrid kidnaps you as in vanilla.

**Arrest path**:
- You must first see how Grelod treats the children. You don't need to have met Aventus.
- Ask a Riften guard to arrest her: pay a bribe, use your Thane status, or explore the orphanage for evidence that unlocks a Speech check. Then witness the arrest.
- You can visit her in jail. Tell Aventus; back in Riften, check on the children with Constance. You'll hear Grelod was found dead in her cell (the Brotherhood fulfilled the contract itself).
- **Warning**: since you didn't kill her, Astrid won't kidnap you, which locks you out of joining the Dark Brotherhood the usual way. If you arrested her but haven't told Aventus yet, you can still go to the jail and kill her yourself to get back on the Brotherhood path. In LoreRim, Destroy The Dark Brotherhood - Quest Expansion adds another way to be kidnapped (below). Author's console fix if you regret it: `setstage db01 255`.

**Other**: many small reactions. Steal her favorite wine and she rants about thieving foreigners; finding her secret room unlocks new guard dialogue; Constance reacts to every ending.

### Destroy The Dark Brotherhood - Quest Expansion

**Another way to be kidnapped**: only if you had Grelod **arrested** (Innocence Lost path) and finished that quest by talking to Constance. After that, if **you** kill any NPC who has a Black Sacrament contract in vanilla, Astrid kidnaps you and asks why you stole a kill from the Brotherhood. The targets: Helvard, Lurbuk, Hern, Deekus, Ma'randru-jo, Anoriath, Alain Dufont, Narfi, Agnis, Beitild and Safia (and technically Ennodius Papius, Maluril and Vittoria Vici). Some of these are hostile anyway. If Grelod is still alive, killing them does nothing.

**Destroy the Dark Brotherhood (expanded)**: in Astrid's shack, kill Astrid instead of a prisoner.
1. Report her death to a guard, who sends you to Commander Maro in Dragon Bridge.
2. Maro gives you the Sanctuary's location but **not the password**: investigate the area around the Falkreath Sanctuary to learn it. During the quest you meet a new, voice-acted character, Gaston Bellefort (in vanilla the already-dead author of *The Night Mother's Truth*); the mod page doesn't say exactly where he fits in.
3. Get in and kill the assassins; each has new combat behavior. **Gabriella and Veezara are outside the Sanctuary**: track them down using their contracts (Gabriella's Contract, Veezara's Contract). Some members may be disguised among common folk.
4. Report to Maro for your reward. If you refuse Maro's task after killing Astrid, the quest ends there.

**The three prisoners**: if they're alive and freed at the end, they later turn up in the world. Fultheim the Fearless becomes a **recruitable follower** (but he's a coward and often runs from fights); Vasha joins a bandit gang and still attacks you; Alea ends up in jail after visiting her husband. If you kill one, Astrid is assumed to have killed the rest.

### ACDB - Additional Contracts for the Dark Brotherhood

Nine extra contracts, taken from a **contract board in the dining room** of the Falkreath or Dawnstar Sanctuary. Take a contract and read it to start; collect the reward from Nazir. As with vanilla contracts, you get three dialogue options with each target, and the target loses essential status when you accept.

- Nazeem (Whiterun)
- Braith (Whiterun). Needs a mod that lets you kill children, and LoreRim has none, so this contract can't be completed.
- Taarie and Endarie (Solitude). Gisli takes over Radiant Raiment afterwards.
- Rolff Stone-Fist (Windhelm)
- Lemkil (Rorikstead)
- Thonar Silver-Blood (Markarth): after No One Escapes Cidhna Mine, once Madanach is dead.
- Elenwen (Thalmor Embassy): after Dragonslayer. She is hostile when you enter, so no dialogue.
- Serana: after Kindred Judgment.
- Erikur (Solitude): after The Dainty Sload and Diplomatic Immunity.

**Tip**: for the Embassy's high-level locks, there's a master key on a wooden table upstairs in the Thalmor barracks. With the Wax Key perk you get it when you pick the first lock.

### Listen - Dark Brotherhood Radiant Quests

Makes the Night Mother give you contracts as Listener.

**How to start**: finish **The Silence Has Been Broken** (after Hail Sithis!) and speak to the Night Mother.

**How it works**: each time you talk to her, up to five contracts start (75% chance each by default, so usually three to five). Targets are vanilla NPCs across all nine holds, about sixty in total, each with a reason someone wants them dead and a schedule that gives you a chance at them; some are cut vanilla Brotherhood targets. Payment is left at a **Dead Drop** outside Riften, Solitude, Markarth, Whiterun or in Eastmarch. You can pick it up before or after the kill. You can also **assign a contract to another Brotherhood member**, who keeps the payment. Default pay is 500 gold (±100) per contract; pay and contract chance are MCM settings. Vanilla's "The Dark Brotherhood Forever" is disabled.

**Warning**: none of the targets are essential or protected, and the author warns that killing an NPC early might break a quest that needs them.

### Penitus Oculatus

A new questline for characters who destroyed the Dark Brotherhood: join the Emperor's security service and hunt down the rest of it. Voiced with AI (ElevenLabs).

**How to start**: complete **Destroy the Dark Brotherhood!** (above), then speak to Commander Maro to join.

**Radiant assignments from Maro**:
- Unfinished Business: eliminate an escaped Dark Brotherhood remnant.
- House Cleaning: eliminate rogue Penitus Oculatus agents.
- Paperwork: obtain documents from a Thalmor agent, without trouble with the hold's authorities.
- Inquisition: eliminate a noble working for the Aldmeri Dominion (clandestine).
- Troubleshoot: eliminate a Thalmor agent interfering with Penitus Oculatus operations (clandestine).

**The questline** (after a few assignments):
1. **Unfinished Business (informant)**: a Dark Brotherhood target offers to defect. Either escort them to the Penitus Oculatus outpost, where they give you a note with the whereabouts of the leadership, or kill them and search their body. Both lead to Cicero and Babette.
2. **Bad Blood**: kill Babette.
3. **Fool's Errand**: kill Cicero and read his journal for the Dawnstar Sanctuary passphrase ("innocence, my brother").
4. **A Nest of Vipers**: enter the Dawnstar Sanctuary, clear it, and read the journal there, which uncovers a plot to assassinate the Emperor.
5. **Loose Ends**: kill Amaund Motierre (and Rexus, per the mod page).

**Rewards**: along the way you can get the Dark Brotherhood questline's unique items: Jeweled Amulet, Olava's Token, Ancient Shrouded Armor, Cicero's Journal, Jarrin Root, Gourmet's Writ of Passage, Windshear, the wedding wreath/sandals/dress, Emperor's Robes, Cicero's clothes, Gilded Wristguards, Muiri's Ring, Nightweaver's Band and Firiniel's End. Both Sanctuaries (Falkreath and Dawnstar) become usable, converted for Penitus Oculatus use. There's an **optional follower**, and you can free torture victims for a reward.

**Tips / warnings**: the author warns that loading an earlier save without restarting the game can leave the world partly un-reset and break this (or any) quest. Quit to desktop before reloading older saves.

**LoreRim changes**: a patch for Andrealphus Scene Tweaks is installed.

## Bards College

In the base game, you walk in, are asked to get a poem from a dungeon, bring it to Solitude, start a festival and you're a bard who can't play an instrument at a college with nothing to teach. In LoreRim:
- **Instruments are playable** thanks to **Skyrim's Got Talent**.
- **Boozy Obnoxious and Opulent Bards** adds **Speech perks** for playing.
- Other bards will **teach you** for a fee.
- The College has exams, a poetry contest, Daedric lessons, a restored quest and an excavation.

### Skyrim's Got Talent - Improve As a Bard

The mod that makes **lute, flute and drum playable** (songs from BA Bard Songs, also installed).

**How to play**: activate an instrument in your inventory. A song lasts about 35 seconds; press Activate to stop early, but then the song doesn't count.

**Progress**: each instrument has five ranks: Clueless, Beginner, OK, Pretty Good and Master. A finished song gives 1 to 5 points, and about 25 points take you up a rank. Each rank unlocks 3 to 8 new songs.
- +2 points per song if you've **finished the Bards College questline**.
- +2 points per song while Well Rested.
- −2 points while tired (this mod's debuff) or diseased.
- **Lessons**: most inn bards can teach you once each for **100 gold** (you need to carry an instrument). Each lesson gives +10 points to all three instruments, so seek out every bard.

**Buffs and debuffs** (10 minutes, may apply after a song, don't stack):
- Ranks 1-2 give debuffs, rank 3 nothing, ranks 4-5 buffs.
- Drum: ±10 / ±20 Health.
- Flute: ±10% / ±20% prices.
- Lute: ±10 / ±20 Stamina and Magicka.

**Other**:
- NPCs react to your playing (50+ reactions): they gather round when you're good and mock you when you're bad. At rank 3 they ignore you.
- When you play well at an inn you may get small tips. You can **tip bards** too.

**LoreRim changes**: Show in UI (shows your instrument mastery), the Player Reactions add-on, Beginner Bard Animations, and a demo patch are installed alongside it.

### Boozy Obnoxious and Opulent Bards

Adds **bard perks to the Speech tree** (Requiem version). Most effects trigger more often the higher your mastery of the instrument (Skyrim's Got Talent ranks):
- **Battle Muse** (Speech 0): playing in battle can inspire allies (drum), soothe foes (flute) or sow chaos among enemies (lute).
- **Windborne Melody** (25): playing no longer slows you down.
- **Standing Ovation** (25): bonuses from playing for a crowd at inns are doubled and last twice as long.
- **Boozy Bard** (25): alcohol has no negative effects, and playing drunk strengthens your music and your bardic weapons.
- **Skald** (50): keep playing in combat for more: drums bolster allies, lute and flute weaken enemies' defenses.
- **Song of Power** (50): your music periodically releases a shockwave that knocks enemies back.
- **Symphony of Storms** (75): your playing calls down elemental storms, different for each instrument.
- **Ethereal Echo** (75): drink Ectoplasm before playing and the drum burns nearby undead, the flute makes them flee, and the lute banishes lesser Daedra.

**The lute as a weapon**: drop your lute on the ground and it turns into a melee lute you can fight with (from Instruments of Torture - Melee Lute). Drop that and it turns back into a playable lute, keeping enchantments and improvements.

### JS Instruments of Skyrim SE

**Not a gameplay mod**: new models and textures for the lute, flute and drum. Its small plugin gives the three College quest instruments (Finn's Lute, Pantea's Flute and Rjorn's Drum) their own unique looks.

### Tome Trials - Bardic College Book Exams

History exams for Speech experience.

**How to start**: join the Bards College, then tell the history teacher (Giraud Gemane) you're interested in history.

**How it works**:
- Buy history books from him, read them, then take a multiple-choice exam on each one. A pass earns Speech experience.
- There are 36 exams in three tiers. The next tier unlocks when you've passed every exam of the previous one and have Speech 50 (tier 2) or 75 (tier 3).
- The experience scales with your Speech level and the book's tier, so you won't always see a "Speech increased" message. At high levels it takes two or three exams per level.
- Voiced with AI (Tortoise TTS).

**LoreRim changes**: the Experience patch is installed, which connects the exams to the Experience leveling mod. The page doesn't say exactly what it gives.

**Tip**: the questions are specific (dates, names, who did what). Read the book properly first.

### Poetic Duel

Challenge Aia Arria at the Bards College, who claims to have memorized every song book in Skyrim.

**How to start**: ask Aia why she's so arrogant, then challenge her claim.

**How it works**: a menu asks you to fill in parts of a random poem from memory. There are six song books: *The Betrayed*, *Death Blow of Abernanit*, *Song of the Alchemists*, *Pirate King of the Abecean*, *The Third Door* and *Song of the Askelde Men*. You have to find them yourself. Each book can be tested three times; the second and third rounds need Speech 50 and 75 and get harder.

**Reward**: a Speech skill increase for each pass.

### Typography Training

Learn the Daedric alphabet from Viarmo.

**How to start**: join the Bards College, then ask Viarmo to teach you the Daedric alphabet.

**How it works**:
- Four lessons of six or seven letters each. Viarmo shows the glyphs one at a time and quizzes you now and then.
- At the end of a lesson comes a timed exam: type the Daedric words shown before the hourglass runs out.
- Pass most of them to earn a Speech level and unlock the next lesson. Repeating a lesson gives no more levels.
- Voiced with AI (Tortoise TTS).

**LoreRim changes**: a patch ties Abyssal Tides Magic to it. That mod's spell tomes (Abyssal Impact, Abyssal Ink Bolt, Apocryphal Gates, Chakram Shields, Conjure Lurker, Conjure Watcher, Fatecarver, Runeblades, Runemend) **can only be learned once you've progressed far enough in Typography Training**. Reading one too early shows a message instead. The required lesson differs by tome.

### Collecting the Edda

Restores a cut vanilla quest.

**How to start**: finish **Tending the Flames**, then talk to Giraud Gemane.

**Walkthrough**: collect fragments of the Poetic Edda from **five bards** anywhere in Skyrim by talking to them, then take the fragments to Giraud. The fragments are inventory items but can't be read.

**Reward**: leveled gold and a Speech bonus (the author added these; Bethesda left no reward in the files).

### Bards College Excavation

After Tending the Flames, the College sets up a dig at **Dead Men's Respite** with two new voiced bards, Rothen and Birinna.

**How to start**: finish **Tending the Flames**. The camp appears the next time you travel to Dead Men's Respite.

**What's there**:
- On weekdays the two bards work in the camp and inside the tomb and practise their instruments for half an hour. On weekends they shop in Solitude and spend Saturday night at the College; if you've finished Laid to Rest they dine at Moorside Inn in Morthal on weekdays.
- Their journals in the camp tell their backstories.
- A larger tent for Giraud (he doesn't visit) and a spare tent you can use.

**Repeatable quest**: once the tomb respawns (30 days after clearing it), ask Rothen or Birinna for work. Clear Dead Men's Respite by killing its boss, then report back. The reward is the same every time. You can say no without the quest going into your journal.

## Vigil of Stendarr

### Soldier of Stendarr

Turn in monster trophies to any Vigilant of Stendarr while wearing an **Amulet of Stendarr**:
- 5 vampire dust: 200 gold.
- 2 werewolf pelts: 300 gold.
- 1 daedra heart: 500 gold.

It's repeatable dialogue with no quest marker. LoreRim also has the voiced add-on, so the dialogue is voiced.

### Stendarr Rising - The Hall of the Vigilant Rebuild

A "Hearthfire lite" rebuild of the Hall of the Vigilant after the vampires burn it down at the start of Dawnguard.

**How to start**: after the Hall is destroyed, activate the **carpenter's workbench in the shed** at the ruins.
- In vanilla the attack comes with Dawnguard at level 10.
- In LoreRim, Dawnguard's start also needs **Laid to Rest** done (Sensible Dawnguard Prerequisite), and Timing is Everything sets the level, which LoreRim raises to **30**.

**Building**:
- Clear the rubble, relight the forge, build towers and a fortified entrance, and mend the roof, walls and windows.
- Fit the door. The Hall then becomes an interior cell and your home.
- Add a chapel, kitchen, crafting areas and barracks, then dig a cellar with a vault for confiscated Daedric artifacts.
- Each step takes a little time, and materials are modest. Extra iron, silver and clay deposits are added nearby. General stores (such as the Riverwood Trader) sell glass and straw; sawmills sell lumber.
- **Craft the Hall and Vault keys at the forge.** Crafting the Hall key puts you in the Vigilant faction; without it, Vigilants call you a trespasser.

**Recruits**:
- Eight Vigilants with their own routines guard the gates and patrol.
- Among them are two Expert trainers (Restoration and One-Handed) and two followers.
- You can buy two armored huskies and a horse, Mercy, at the workbench.
- Recruits and animals are protected.

**Night raids**: once the door is fitted, vampires and werewolves attack between midnight and dawn, at random strength and frequency (MCM settings, or turn them off).

**Warnings**:
- By default **vampires and werewolves can't use the workbench** (MCM toggle).
- Visit the Hall before it's destroyed to see the small versions of its buildings.
- Items left in chests or on the ground in the destroyed Hall (Dawnguard, Alternate Start and Cutting Room Floor add chests there) **can't be reached once the door is fitted**. Empty them first.
- Five new Stendarr books are added: *Saint Pelin*, *Resolute*, *The Collected Works of Ptolus the Bright*, *The Four Abominations*, *Rituals of the Harmonious Masters*.
