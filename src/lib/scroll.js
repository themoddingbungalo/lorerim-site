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

/** The `behavior` for a scripted scroll: instant for readers who asked for less motion. */
export const scrollBehavior = () => (reducedMotion() ? 'auto' : 'smooth');

/** Phone and tablet widths: the same 900px the stylesheets switch layout at. */
export const narrow = () => matchMedia('(max-width: 900px)').matches;

/** The id in the address (`#id`), decoded; '' when there is none. */
export const hashId = () => decodeURIComponent(location.hash.slice(1));

/**
 * Call `fn` whenever the address's #id changes. With `history`, also when the reader goes back or
 * forward to an address with no #id (which fires no hashchange). Returns an unsubscribe, so an
 * effect can `return onHash(fn)`.
 */
export function onHash(fn, { history = false } = {}) {
  const events = history ? ['hashchange', 'popstate'] : ['hashchange'];
  events.forEach((e) => addEventListener(e, fn));
  return () => events.forEach((e) => removeEventListener(e, fn));
}
