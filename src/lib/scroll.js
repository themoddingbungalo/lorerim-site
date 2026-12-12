// One passive scroll/resize listener for the whole page, batched into a single rAF.
const subs = new Set();
let queued = false;

function run() {
  queued = false;
  const y = window.scrollY;
  const vh = window.innerHeight;
  subs.forEach((fn) => fn(y, vh));
}

function queue() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(run);
}

/** Call `fn(scrollY, viewportHeight)` now and on every scroll or resize. Returns an unsubscribe. */
export function onScroll(fn) {
  if (subs.size === 0) {
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
  }
  subs.add(fn);
  fn(window.scrollY, window.innerHeight);
  return () => {
    subs.delete(fn);
    if (subs.size === 0) {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    }
  };
}

export const clamp01 = (n) => Math.min(1, Math.max(0, n));

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
