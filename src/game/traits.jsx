// Entry of the Traits guide. The list below is what src/guides/game.js reads for it (gameFiles there).
import { mountGame } from './mount.js';

mountGame(
  'traits',
  import.meta.glob(
    [
      '../../content/game/manifest.json',
      '../../content/game/traits.json',
    ],
    { import: 'default', eager: true }
  )
);
