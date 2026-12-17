import { render, root } from './lib/render.jsx';
import './styles/doc.css';
import './styles/support.css';
import './styles/guides.css';
import './styles/codex.css';
import Guides from './pages/Guides.jsx';

/**
 * Renders the guides hub, a group page or one guide into #root.
 * `game` is the page data of a guide fed by the imported game data; its entry in src/game/ passes it.
 */
export function mount(game) {
  render(<Guides doc={root.dataset.doc} group={root.dataset.group} game={game} />);
}

// The entry of every guide page except the game data guides, which call mount() themselves.
if (!('game' in root.dataset)) mount();
