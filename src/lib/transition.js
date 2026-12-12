// Page-to-page fade for browsers without cross-page view transitions (the inline <style> in each
// HTML file handles the rest, and marks those browsers with html.no-vt). Only the page content
// fades; the nav stays.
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
  if (still() || !document.documentElement.classList.contains('no-vt')) return;
  e.preventDefault();
  document.documentElement.classList.add('is-leaving');
  setTimeout(() => {
    window.location.href = to.href;
  }, OUT_MS);
});

// Coming back with the back button can restore the faded-out page as it was left.
window.addEventListener('pageshow', () => document.documentElement.classList.remove('is-leaving'));
