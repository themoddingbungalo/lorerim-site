import { useId } from 'react';
import { EMBLEM_PATH, EMBLEM_VIEWBOX } from './emblemShape.js';
import { LR_GLYPHS } from './lrShape.js';

// The wordmark's "LR", at the same size the 3D hero uses (0.98 units tall), y flipped for SVG.
const LR_PATH = LR_GLYPHS.flatMap(({ outer, holes }) => [outer, ...holes])
  .map((pts) => `M${pts.map(([x, y]) => `${(x * 0.98).toFixed(3)} ${(-y * 0.98).toFixed(3)}`).join('L')}Z`)
  .join('');

/**
 * Flat SVG version of the mark.
 *   core       the centre: 'lr' for the wordmark's LR in silver, true for the small solid diamond, false for none
 */
export default function Emblem({ core = true, className = '', ...rest }) {
  const id = `lr${useId().replace(/[^\w-]/g, '')}`;
  return (
    <svg className={`emblem ${className}`} viewBox={EMBLEM_VIEWBOX} aria-hidden="true" {...rest}>
      <path d={EMBLEM_PATH} fill="currentColor" />
      {core === 'lr' && (
        <>
          {/* Brushed silver, like the wordmark: bright at the top, cooler grey below. */}
          <linearGradient id={id} x1="0" y1="-0.5" x2="0.2" y2="0.5" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.55" stopColor="#d9dde0" />
            <stop offset="1" stopColor="#8f989d" />
          </linearGradient>
          <path d={LR_PATH} fill={`url(#${id})`} fillRule="evenodd" stroke="#131315" strokeWidth="0.03" paintOrder="stroke" />
        </>
      )}
      {core === true && <path d="M0 -0.34L0.24 0L0 0.34L-0.24 0Z" fill="currentColor" />}
    </svg>
  );
}
