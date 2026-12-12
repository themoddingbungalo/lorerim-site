import { EMBLEM_PATH, EMBLEM_VIEWBOX } from './emblemShape.js';

/** Flat SVG version of the mark. `core` adds the small solid diamond in the middle. */
export default function Emblem({ core = true, className = '', ...rest }) {
  return (
    <svg className={`emblem ${className}`} viewBox={EMBLEM_VIEWBOX} aria-hidden="true" {...rest}>
      <path d={EMBLEM_PATH} fill="currentColor" />
      {core && <path d="M0 -0.34L0.24 0L0 0.34L-0.24 0Z" fill="currentColor" />}
    </svg>
  );
}
