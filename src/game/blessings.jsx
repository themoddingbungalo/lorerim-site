// Entry of the Blessings guide. The list below is what src/guides/game.js reads for it (gameFiles there).
import { mountGame } from './mount.js';

mountGame(
  'blessings',
  import.meta.glob(
    [
      '../../content/game/manifest.json',
      '../../content/game/deities.json',
    ],
    { import: 'default', eager: true }
  )
);
