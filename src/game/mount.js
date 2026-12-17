// Shared by the entries in this folder: one per guide fed by the imported game data (content/game/).
// Each entry imports just the files its guide shows, as ordinary static imports, so they download
// with the page and it renders in one go (see the note on first paint in guides.jsx).
import { mount } from '../guides.jsx';
import { buildGame } from '../guides/game.js';

/** `files` is an eager import.meta.glob over content/game/, default imports. */
export function mountGame(id, files) {
  const get = (name) => files[`../../content/game/${name}.json`];
  mount({ data: buildGame(id, get) });
}
