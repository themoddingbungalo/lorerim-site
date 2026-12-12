// The site's mark: a diamond drawn with four brush strokes plus a thin echo, in the spirit of
// the Norden UI main-menu frame. One definition feeds the SVG (nav, favicon, fallbacks) and
// the extruded 3D version in the hero.
//
// Each stroke starts square and full width (`w`) at `from`, holds that width until `at`
// (0..1 along its length), then tapers to a point at `to`, like a brush lifting off.
// Coordinates: x right, y up, the diamond's corners sit at (±1, 0) and (0, ±1).
export const STROKES = [
  { from: [-1.06, -0.06], to: [0.36, 1.36], w: 0.15, at: 0.42 }, // left corner up past the top
  { from: [0.06, -1.06], to: [-1.2, 0.2], w: 0.17, at: 0.6 }, // bottom corner to the left
  { from: [-0.06, -1.06], to: [1.2, 0.2], w: 0.17, at: 0.6 }, // bottom corner to the right
  { from: [1.05, -0.05], to: [0.12, 0.88], w: 0.13, at: 0.3 }, // right corner up, stops short
  { from: [1.25, 0.03], to: [0.36, 0.92], w: 0.045, at: 0.25 }, // echo
];

/** Outline points [x, y] of one stroke. */
export function outline({ from, to, w, at }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * (w / 2);
  const ny = (dx / len) * (w / 2);
  const px = from[0] + dx * at;
  const py = from[1] + dy * at;
  return [
    [from[0] + nx, from[1] + ny],
    [px + nx, py + ny],
    to,
    [px - nx, py - ny],
    [from[0] - nx, from[1] - ny],
  ];
}

/** SVG path data for the whole mark (y flipped for screen space). */
export const EMBLEM_PATH = STROKES.map(
  (s) =>
    `M${outline(s)
      .map(([x, y]) => `${x.toFixed(3)} ${(-y).toFixed(3)}`)
      .join('L')}Z`
).join('');

export const EMBLEM_VIEWBOX = '-1.4 -1.5 2.8 2.8';
