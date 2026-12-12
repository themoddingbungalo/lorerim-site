import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import './styles/base.css';
import './styles/readme.css';
import Readme from './pages/Readme.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Readme />
  </StrictMode>
);
