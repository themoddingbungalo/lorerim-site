// Entry of the Perks guide. The list below is what src/guides/game.js reads for it (gameFiles there).
import { mountGame } from './mount.js';

mountGame(
  'perks',
  import.meta.glob(
    [
      '../../content/game/manifest.json',
      '../../content/game/skills.json',
      '../../content/game/perk-player-level-reqs.json',
      '../../content/game/perks/*.json',
    ],
    { import: 'default', eager: true }
  )
);
