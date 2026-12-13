// Entry of the Destiny guide. The list below is what src/guides/game.js reads for it (gameFiles there).
import { mountGame } from './mount.js';

mountGame(
  'destiny',
  import.meta.glob(
    [
      '../../content/game/manifest.json',
      '../../content/game/skills.json',
      '../../content/game/perk-player-level-reqs.json',
      '../../content/game/perks/index.json',
      '../../content/game/perks/destiny.json',
    ],
    { import: 'default', eager: true }
  )
);
