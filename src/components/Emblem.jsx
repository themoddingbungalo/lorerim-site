import { EMBLEM_PATH, EMBLEM_VIEWBOX } from './emblemShape.js';
import { LR_GLYPHS } from './lrShape.js';

// The wordmark's "LR", at the same size the 3D hero uses (0.98 units tall), y flipped for SVG.
const LR_PATH = LR_GLYPHS.flatMap(({ outer, holes }) => [outer, ...holes])
  .map((pts) => `M${pts.map(([x, y]) => `${(x * 0.98).toFixed(3)} ${(-y * 0.98).toFixed(3)}`).join('L')}Z`)
  .join('');

/**
 * Flat SVG version of the mark.
 *   core       the centre: true for the small solid diamond, 'lr' for the wordmark's LR, false for none
 */
export default function Emblem({ core = true, className = '', ...rest }) {
  return (
    <svg className={`emblem ${className}`} viewBox={EMBLEM_VIEWBOX} aria-hidden="true" {...rest}>
      <path d={EMBLEM_PATH} fill="currentColor" />
      {core === 'lr' && <path d={LR_PATH} fill="var(--gold)" fillRule="evenodd" />}
      {core === true && <path d="M0 -0.34L0.24 0L0 0.34L-0.24 0Z" fill="currentColor" />}
    </svg>
  );
}
