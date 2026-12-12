import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import './lib/transition.js';
import './styles/base.css';
import './styles/doc.css';
import './styles/support.css';
import Support from './pages/Support.jsx';

const root = document.getElementById('root');

createRoot(root).render(
  <StrictMode>
    <Support doc={root.dataset.doc} />
  </StrictMode>
);
