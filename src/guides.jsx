import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import './lib/transition.js';
import './styles/base.css';
import './styles/doc.css';
import './styles/support.css';
import './styles/guides.css';
import Guides from './pages/Guides.jsx';

const root = document.getElementById('root');

// Rendered synchronously: this script blocks first paint, so a new page never shows without its nav.
flushSync(() =>
  createRoot(root).render(
    <StrictMode>
      <Guides doc={root.dataset.doc} group={root.dataset.group} />
    </StrictMode>
  )
);
