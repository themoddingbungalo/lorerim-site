import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import './lib/transition.js';
import './styles/base.css';
import './styles/doc.css';
import Readme from './pages/Readme.jsx';

// Rendered synchronously: this script blocks first paint, so a new page never shows without its nav.
flushSync(() =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Readme />
    </StrictMode>
  )
);
