// Writes public/favicon.svg: the diamond emblem with the wordmark's silver "LR" in the centre, the same
// mark the nav shows on phones (Emblem core="lr"), on a dark rounded tile so it reads on light tab bars.
// Built from the shared shape data, so it stays in step with the logo. Run: npm run gen:favicon
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EMBLEM_PATH } from '../src/components/emblemShape.js';
import { LR_GLYPHS } from '../src/components/lrShape.js';

const LR_PATH = LR_GLYPHS.flatMap(({ outer, holes }) => [outer, ...holes])
  .map((pts) => `M${pts.map(([x, y]) => `${(x * 0.98).toFixed(3)} ${(-y * 0.98).toFixed(3)}`).join('L')}Z`)
  .join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.4 -1.5 2.8 2.8">\
<linearGradient id="s" x1="0" y1="-0.5" x2="0.2" y2="0.5" gradientUnits="userSpaceOnUse">\
<stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#d9dde0"/><stop offset="1" stop-color="#8f989d"/>\
</linearGradient>\
<rect x="-1.4" y="-1.5" width="2.8" height="2.8" rx="0.4" fill="#131315"/>\
<g transform="translate(0 -.1) scale(.96)">\
<path d="${EMBLEM_PATH}" fill="#c3c6c9"/>\
<path d="${LR_PATH}" fill="url(#s)" fill-rule="evenodd" stroke="#131315" stroke-width="0.05" paint-order="stroke"/>\
</g></svg>
`;

writeFileSync(resolve(import.meta.dirname, '../public/favicon.svg'), svg);
console.log(`public/favicon.svg  ${svg.length} bytes`);
