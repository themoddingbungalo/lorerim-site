// Entry of the Races guide. The list below is what src/guides/game.js reads for it (gameFiles there).
import { mountGame } from './mount.js';

mountGame(
  'races',
  import.meta.glob(
    [
      '../../content/game/manifest.json',
      '../../content/game/races.json',
      '../../content/game/skills.json',
    ],
    { import: 'default', eager: true }
  )
);
