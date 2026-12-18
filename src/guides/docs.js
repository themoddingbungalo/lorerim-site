// The guides, grouped as they are listed on the hub and in the sidebar. Plain JS so both the site
// and scripts/gen-pages.mjs (which writes each page's HTML file) can read it.
//
// To add a guide: write content/guides/<id>.md, add it to a group here, then run `npm run gen:pages`.
// A guide's address is /guides/<group>/<slug>/, matching the old lorerim.com links; slug defaults to the id.
//   slug: 'race'   use this in the address instead of the id (keep old links working; avoid changing it)
//   image: true    the hub card shows public/img/guides/card-<id>.webp (otherwise the icon)
//   open: true     entries are shown open, as a list, instead of as fold-outs
//   kind: 'cards'  the page is a card browser fed by content/guides/<id>.json instead of markdown
//   og: 'img/readme.webp'  the picture behind the link preview (otherwise the card picture, or the group's)
//   hub: false     no card on the guides hub or its group page (reached another way: Starting a new game's button)
//   uses: { roster: 'followers' }  with kind: 'cards': another guide's file this page also reads, and the name it gets
//   kind: 'game'   the page is a card browser fed by the imported game data in content/game/
//                  (src/guides/game.js decides what each of these shows; they have no file in content/guides/)
export const GUIDES = [
  {
    id: 'character',
    title: 'Character',
    desc: 'Who you are: race, birthsign, faith, traits and what you may yet become.',
    items: [
      { id: 'starting-a-new-game', title: 'Starting a new game', desc: 'How a new character begins: the Alternate Perspective start and every start option LoreRim offers.', icon: 'play', og: 'img/readme.webp', kind: 'cards', noun: 'starts', hub: false },
      { id: 'races', slug: 'race', title: 'Races', desc: 'Starting stats, regeneration, abilities and skills for every playable race.', image: true, kind: 'game', noun: 'races' },
      { id: 'birthsigns', slug: 'birthsign', title: 'Birthsigns', desc: 'The thirteen birthsigns and what each grants.', image: true, kind: 'game', noun: 'birthsigns' },
      { id: 'traits', title: 'Traits', desc: 'Character-defining traits, each a trade of strength for weakness.', image: true, kind: 'game', noun: 'traits' },
      { id: 'skills-and-levelling', title: 'Skills & Levelling', desc: 'How you earn XP and level up, what skill points buy, and who trains every skill.', image: true, kind: 'cards', noun: 'skills' },
      { id: 'perks', title: 'Perks', desc: 'Every skill tree: what each perk does and what it takes to unlock.', image: true, kind: 'game', noun: 'perks' },
      { id: 'destiny', title: 'Destiny', desc: 'The Destiny tree: perks bought with destiny points, and what each one grants.', image: true, kind: 'game', noun: 'perks' },
      { id: 'blessings', slug: 'deity', title: 'Deities', desc: 'Every deity you can follow, their tenets, powers and shrine locations.', image: true, kind: 'game', noun: 'deities' },
      { id: 'supernatural', title: 'Supernatural', desc: 'Vampirism, lycanthropy and lichdom: boons, detriments, racial bonuses and perk trees.', image: true, kind: 'game', noun: 'entries' },
      { id: 'armor', title: 'Armor', desc: 'The traits built into each armor set.', image: true, kind: 'cards', noun: 'armors' },
    ],
  },
  {
    id: 'world',
    title: 'World',
    desc: 'A delevelled world with new locations, expanded cities and far-off lands.',
    items: [
      { id: 'player-homes', title: 'Player Homes', desc: 'Every home you can buy, build or earn, and how to get it.', image: true, kind: 'cards', noun: 'homes' },
      { id: 'food', title: 'Food', desc: 'Every cooking recipe: ingredients, hunger, stamina and buffs.', image: true, icon: 'bowl', kind: 'game', noun: 'recipes' },
      { id: 'standing-stones', title: 'Standing Stones', desc: 'The thirteen standing stones in the world, the blessing each grants and the hold it stands in.', image: true, kind: 'cards', noun: 'stones' },
      { id: 'dolls', title: 'Dolls', desc: 'Collectible dolls that grant passive bonuses, and where they hide.', image: true, icon: 'doll', kind: 'cards', noun: 'dolls' },
      { id: 'followers', title: 'Followers', desc: 'Every follower in the list and where to find them: vanilla, modded, faction members and pets.', image: true, kind: 'cards', noun: 'followers' },
      { id: 'expanded-followers', title: 'Expanded Followers', desc: 'Full profiles of the modded followers and Serana: stats, gear and quest walkthroughs.', image: true, kind: 'cards', noun: 'followers', uses: { roster: 'followers' } },
    ],
  },
  {
    id: 'quests',
    title: 'Quests',
    desc: 'DLC-sized adventures, new factions and vanilla quests with real choices.',
    items: [
      { id: 'main-quests', slug: 'main', title: 'Main Quests', desc: 'How the main quest, Dawnguard and Dragonborn have changed.', image: true, kind: 'cards', noun: 'changes' },
      { id: 'factions', title: 'Factions', desc: 'Earning your place in the College, Companions, guilds and more.', image: true, kind: 'cards', noun: 'changes' },
      { id: 'quest-expansions', title: 'Quest Expansions', desc: 'Vanilla quests that now give you a choice.', image: true, kind: 'cards', noun: 'quests' },
      { id: 'creation-club', title: 'Creation Club', desc: 'What was removed, reworked or overhauled from the AE content.', image: true, kind: 'cards', noun: 'creations' },
      { id: 'new-lands', title: 'New Lands', desc: 'Far islands, Hammerfell, Coldharbour and Morrowind, each on its own map.', image: true, kind: 'cards', noun: 'lands' },
      { id: 'new-quests', title: 'New Quests', desc: 'New questlines, dungeons, factions and activities.', image: true, kind: 'cards', noun: 'quests' },
    ],
  },
];

/** Site path of a group's page, without the base: 'guides/character/'. */
export const groupPath = (group) => `guides/${group}/`;

export const ALL_GUIDES = GUIDES.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.id, groupTitle: g.title, path: `${groupPath(g.id)}${item.slug ?? item.id}/` }))
);

// The opening of a new game, shown at the top of the hub.
export const STARTING = [
  'You spawn in a room in the Helgen inn, thanks to the mod Alternate Perspective. There you choose your race.',
  'After choosing your race and naming your character, let the game load the mods that require starting up.',
  'You are asked to choose a birthsign.',
  'You choose Major and Minor skills. Major skills are boosted by 10 and give you randomized gear associated with them. Minor skills are boosted by 5.',
  'You choose your Blessing. This is based on your starting race, and can be changed later by visiting shrines or completing quests.',
  'You choose 2 traits.',
  'Finally, you approach the dragon statue to choose your start. Good luck, and enjoy!',
];
