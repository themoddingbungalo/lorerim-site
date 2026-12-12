// Page-to-page fade. Each HTML file paints the dark ground and fades #root in from its own
// inline <style> (so nothing waits on the stylesheet); this fades the page out before leaving.
const OUT_MS = 260;

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href]');
  if (!a || a.target || a.hasAttribute('download')) return;
  const to = new URL(a.href, window.location.href);
  if (to.origin !== window.location.origin) return;
  // Same page (a #section link): let the browser scroll.
  if (to.pathname === window.location.pathname && to.search === window.location.search) return;
  if (still()) return;
  e.preventDefault();
  document.documentElement.classList.add('is-leaving');
  setTimeout(() => {
    window.location.href = to.href;
  }, OUT_MS);
});

// Coming back with the back button can restore the faded-out page as it was left.
window.addEventListener('pageshow', () => document.documentElement.classList.remove('is-leaving'));
