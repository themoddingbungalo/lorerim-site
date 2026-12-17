// What every page entry shares: the font, the page-to-page fade, the base styles and the render itself.
import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import './transition.js';
import '../styles/base.css';

export const root = document.getElementById('root');

/**
 * Renders a page into #root. Synchronously: the entry script blocks first paint, so a new page never
 * shows without its nav.
 */
export function render(page) {
  flushSync(() => createRoot(root).render(<StrictMode>{page}</StrictMode>));
}
