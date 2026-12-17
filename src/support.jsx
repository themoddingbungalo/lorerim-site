import { render, root } from './lib/render.jsx';
import './styles/doc.css';
import './styles/support.css';
import Support from './pages/Support.jsx';

render(<Support doc={root.dataset.doc} />);
