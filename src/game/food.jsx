// Entry of the Food guide. The list below is what src/guides/game.js reads for it (gameFiles there).
import { mountGame } from './mount.js';

mountGame(
  'food',
  import.meta.glob(
    [
      '../../content/game/manifest.json',
      '../../content/game/food.json',
    ],
    { import: 'default', eager: true }
  )
);
