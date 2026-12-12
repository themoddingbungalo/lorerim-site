// All of the home page's copy lives here, so it can be edited without touching components.
// Images are files in public/img/.

export const HERO = {
  kicker: 'A Wabbajack modlist for Skyrim Anniversary Edition',
  tagline: 'Requiem roleplaying. Modern combat. Every part of Skyrim, overhauled.',
};

export const INTRO = {
  kicker: 'What is LoreRim?',
  title: 'This is Skyrim, modernized.',
  lead: 'LoreRim rebuilds Skyrim as a modern action game, then brings back the roleplaying the original left out.',
  // Three short points under the paragraph. icon: a name from src/components/Icons.jsx.
  pillars: [
    {
      icon: 'sword',
      title: 'Modern action',
      text: 'Combat, animations and enemies are overhauled, and foes from earlier Elder Scrolls games return.',
    },
    {
      icon: 'mountain',
      title: 'A bigger world',
      text: 'Cities are larger, forests are lush, and lost areas from previous games are back on the map.',
    },
    {
      icon: 'book',
      title: 'Roleplay, true to lore',
      text: 'Immersion, roleplaying and progression come first, without breaking the lore.',
    },
  ],
  image: 'img/intro.webp',
  imageAlt: 'A dragon lowers its head toward the player on a snowy mountain at night',
  stats: [
    { value: 3800, suffix: '+', label: 'mods, installed and patched for you' },
    { value: 2, label: 'profiles: Default and Ultra' },
    { value: 4, label: 'ENB presets to choose from' },
    { value: 600, suffix: ' GB', label: 'of Skyrim, downloaded and installed' },
  ],
};

export const CHAPTERS = [
  {
    id: 'combat',
    kicker: 'Combat',
    title: 'Modern Combat, Animations & Gameplay',
    image: 'img/combat.webp',
    lead: 'The best combat available for Skyrim, in first and third person.',
    // [label, text]: short points under the lead
    points: [
      ['Weighty hits', 'Every setting is tuned so each attack feels visceral.'],
      ['First person too', 'Its own stances, dodges and bow dodge shots.'],
      ['Power you earn', 'Flashy moves like Rapid Bow Combo are toned down and perk-locked.'],
    ],
    tags: ['Attack - MCO-DXP', 'Chocolate Poise', 'Stances', 'Precision', 'SCAR 2', 'Combat Pathing Revolution'],
  },
  {
    id: 'world',
    kicker: 'World',
    title: 'Visuals, Atmosphere & World',
    image: 'img/world.webp',
    lead: "Every hold modernized, from Whiterun's tundra to the depths of Blackreach.",
    // [label, text]: short points under the lead
    points: [
      ['Distinct regions', "Each hold keeps Skyrim's own biome and feels unique."],
      ['Handpicked visuals', 'Textures and meshes chosen from hundreds of mods.'],
      ['Bigger cities', 'Larger towns and new places across the landscape.'],
      ['Live in it', 'Go fishing or camping, pet a dog or cat, become a bard.'],
    ],
    tags: ['Vanaheimr Landscapes & Caves', 'NAT3 Weather', 'Lux', 'Lux Via', 'Lux Orbis', 'Dawnfire', 'Cabbage', 'Amon', 'Rudy'],
  },
  {
    id: 'arsenal',
    kicker: 'Arsenal',
    title: 'New Armors, Weapons & Spells',
    image: 'img/arcane.webp',
    lead: 'New gear and mechanics for every playstyle.',
    // [label, text]: short points under the lead
    points: [
      ['Stealth', 'Light armors, bow mechanics, throwing daggers, smoke bombs and weapon oils.'],
      ['Magic', 'Hundreds of new spells across every school.'],
      ['Weapons', 'Spears, javelins, pikes, halberds, katanas, tantos and shortswords.'],
      ['Armor on NPCs', 'Every race gets new armor sets, worn by NPCs, so crafting is optional.'],
    ],
    tags: ['Apocalypse', 'Triumvirate', "Kittytail's Spells", 'Requiem - Magic Redone'],
  },
  {
    id: 'quests',
    kicker: 'Roleplay',
    title: 'Quests, Lands & Roleplaying',
    image: 'img/quests.webp',
    lead: "Requiem's roleplaying philosophy, taken further.",
    // [label, text]: short points under the lead
    points: [
      ['New voices', 'Hundreds of new NPC dialogues.'],
      ['Reworked guilds', 'Companions, College, Thieves Guild, Dark Brotherhood and Bards College quests overhauled.'],
      ['New lands', 'DLC-sized quest mods with hours of lore-friendly content.'],
      ['One game', 'Everything rebalanced and patched to play together.'],
    ],
    tags: ['The Gray Cowl of Nocturnal', 'Project AHO', 'Sirenroot', 'Siege at Icemoth', 'Unfaltered Virtue', 'Olenveld', 'Saints & Seducers Extended Cut', 'Clockwork'],
  },
];

export const REQUIREMENTS = {
  kicker: 'Before you install',
  title: 'Performance, Requirements & Stability',
  body: [
    'LoreRim has been optimized and bugfixed by hand for the smoothest and most playable ultra-modded experience possible. Meshes are checked so polygon counts never tank FPS for little visual gain. Texture sizes are chosen by how the texture is actually applied in the world. Custom edits reduce draw calls, and hundreds of files are packed into BSAs for VRAM optimization.',
  ],
  // The essentials, whatever profile you pick.
  essentials: [
    { name: 'Skyrim Anniversary Edition', note: 'Legal Steam copy, English, latest version' },
    { name: 'Visual C++ and .NET Runtime', note: 'Latest versions, even if you think you have them' },
    { name: 'Pagefile', note: '40 GB minimum' },
    { name: 'Memory', note: '16 GB of RAM' },
    { name: 'Processor', note: '11th gen Intel i7 or AMD equivalent, or better' },
    { name: 'Graphics memory', note: 'Roughly 16 GB for Ultra, 10 GB for Default' },
  ],
  storage: {
    total: 600,
    parts: [
      { label: 'Downloads', size: 250, note: 'any drive' },
      { label: 'Install', size: 350, note: 'must be on an SSD' },
    ],
  },
  // Recommended specs for 1440p, from the ReadMe.
  profiles: [
    {
      id: 'default',
      name: 'Default',
      blurb: '2D tree LODs, no grass LODs, lighter ENB.',
      specs: [
        ['CPU', '10th gen i7 (desktop) or better'],
        ['RAM', '32 GB DDR4 + 40 GB pagefile'],
        ['Storage', 'SATA SSD or higher'],
        ['GPU', 'RTX 3070 (desktop) or better'],
      ],
    },
    {
      id: 'ultra',
      name: 'Ultra',
      blurb: 'Full 3D tree LODs, grass LODs, heavier ENB.',
      specs: [
        ['CPU', '12th gen i7 (desktop) or better'],
        ['RAM', '32 GB DDR4 + 40 GB pagefile'],
        ['Storage', 'M.2 SSD'],
        ['GPU', 'RTX 4070 (desktop) or better'],
      ],
    },
  ],
};

export const CREATOR = {
  kicker: 'About the modlist creator',
  name: 'Biggie Boss',
  // Shown large as the section's headline, credited to `name` and `title` underneath.
  quote: 'I hate vanilla.',
  title: 'The #1 Modlist Enthusiast',
  image: 'img/biggie.webp',
  imageAlt: 'Biggie Boss avatar: a bearded warrior in a headband, painted in bright neon colours',
  body: [
    'Biggie Boss is a modder, YouTuber and streamer focused on Skyrim, best known for playing other Wabbajack modlists live on stream.',
    'After testing list after list, he set out to build the one he wanted to play. LoreRim launched in early 2024, and he has streamed the development of every version since.',
  ],
};

export const COMMUNITY = {
  kicker: 'Join the LoreRim community',
  name: 'The Modding Bungalo',
  title: 'Help, modlists and modders',
  image: 'img/bungalo.svg',
  background: 'img/bungalo-gate.webp',
  intro:
    'The Modding Bungalo is the Discord server LoreRim calls home: a community of modders that hosts several Wabbajack lists, content creators and mod authors.',
  points: [
    'Support for LoreRim, whether you are new to modding or a veteran',
    'More modlists hosted there, with something for everyone',
    'A community that is always ready to help you get started',
  ],
  cta: 'Join the Discord',
  site: 'Visit the website',
};

export const THANKS = [
  ['Halgari', 'for creating Wabbajack'],
  ['Ylikollikas & Althro', 'for answering tons of questions'],
  ['Abandoned by Arkay & Camboi', 'for inspiring a Requiem modlist'],
  ['ProbablyManuel, IxionXVII, NoxCrab & GhoulSmasher', 'for Requiem, its addons and countless patches'],
  ['Hundreds of mod authors', 'who made this modlist possible'],
  ['You', 'for reading this and trying the list'],
];
