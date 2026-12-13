// Entry of the Supernatural guide. The list below is what src/guides/game.js reads for it (gameFiles there).
import { mountGame } from './mount.js';

mountGame(
  'supernatural',
  import.meta.glob(
    [
      '../../content/game/manifest.json',
      '../../content/game/supernatural.json',
      '../../content/game/races.json',
      '../../content/game/skills.json',
      '../../content/game/perk-player-level-reqs.json',
      '../../content/game/perks/index.json',
      '../../content/game/perks/vampire.json',
      '../../content/game/perks/werewolf.json',
      '../../content/game/perks/lich.json',
    ],
    { import: 'default', eager: true }
  )
);
