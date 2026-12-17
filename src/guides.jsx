import { render, root } from './lib/render.jsx';
import './styles/doc.css';
import './styles/support.css';
import './styles/guides.css';
import './styles/codex.css';
import Guides from './pages/Guides.jsx';

/**
 * Renders the guides hub, a group page or one guide into #root. Called by each page's own script,
 * which imports what that page shows and passes it here:
 *   data    a card guide's content/guides/<id>.json, or a game guide's page data (src/game/mount.js)
 *   source  a Markdown guide's text
 *   roster  the Followers guide's data, for a guide that draws on it (docs.js `uses`)
 */
export function mount(content = {}) {
  render(<Guides doc={root.dataset.doc} group={root.dataset.group} {...content} />);
}
