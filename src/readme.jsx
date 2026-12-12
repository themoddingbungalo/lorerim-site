import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import './lib/transition.js';
import './styles/base.css';
import './styles/doc.css';
import Readme from './pages/Readme.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Readme />
  </StrictMode>
);
