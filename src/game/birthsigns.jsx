// Entry of the Birthsigns guide. The list below is what src/guides/game.js reads for it (gameFiles there).
import { mountGame } from './mount.js';

mountGame(
  'birthsigns',
  import.meta.glob(
    [
      '../../content/game/manifest.json',
      '../../content/game/birthsigns.json',
    ],
    { import: 'default', eager: true }
  )
);
