import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import './lib/transition.js';
import './styles/base.css';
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
  const root = document.getElementById('root');
  // Rendered synchronously: this script blocks first paint, so a new page never shows without its nav.
  flushSync(() =>
    createRoot(root).render(
      <StrictMode>
        <Guides doc={root.dataset.doc} group={root.dataset.group} game={game} />
      </StrictMode>
    )
  );
}

// The entry of every guide page except the game data guides, which call mount() themselves.
if (!('game' in document.getElementById('root').dataset)) mount();
