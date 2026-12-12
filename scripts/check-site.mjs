// Opens every page in headless Chrome at a phone and a desktop width, scrolls through it, and reports:
//   - JavaScript errors, console errors, and requests that failed or returned 4xx/5xx
//   - horizontal overflow (the page is wider than the screen), naming the elements that stick out
//   - on desktop, that the home page's hero wordmark flies exactly onto the nav logo
//
//   node scripts/check-site.mjs                 build already in dist/: serves it with vite preview
//   node scripts/check-site.mjs --url http://localhost:5173    use a server that is already running
//   node scripts/check-site.mjs --pages /,/read-me/            only these pages
//   node scripts/check-site.mjs --shots                        save a screenshot per screen-height to .check/
//   node scripts/check-site.mjs --only mobile                  one width (mobile or desktop)
//
// Uses the installed Google Chrome (or CHROME_PATH). Exits with 1 if anything was found.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';
import { SUPPORT } from '../src/support/docs.js';
import { ALL_GUIDES, GUIDES, groupPath } from '../src/guides/docs.js';

const root = resolve(import.meta.dirname, '..');
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true;
};

const VIEWPORTS = {
  mobile: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
};
const viewports = arg('only') ? [arg('only')] : Object.keys(VIEWPORTS);
const shots = Boolean(arg('shots'));
const allPages = [
  '/',
  '/read-me/',
  '/support/',
  ...SUPPORT.map((d) => `/support/${d.id}/`),
  '/guides/',
  ...GUIDES.map((g) => `/${groupPath(g.id)}`),
  ...ALL_GUIDES.map((d) => `/${d.path}`),
];
const pages = typeof arg('pages') === 'string' ? arg('pages').split(',') : allPages;
const LOGO_RUN = Number(readFileSync(resolve(root, 'src/components/Hero.jsx'), 'utf8').match(/LOGO_RUN = ([\d.]+)/)?.[1] ?? 0.6);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Server ------------------------------------------------------------------------------

let server;
let base = typeof arg('url') === 'string' ? arg('url').replace(/\/$/, '') : null;
if (!base) {
  const port = 4317;
  base = `http://localhost:${port}`;
  server = spawn(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(port), '--strictPort'], { cwd: root });
  let out = '';
  server.stdout.on('data', (d) => (out += d));
  server.stderr.on('data', (d) => (out += d));
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(base)).ok) break;
    } catch {}
    if (i > 100) {
      console.error(`vite preview did not start (did you run npm run build?)\n${out}`);
      process.exit(1);
    }
    await wait(150);
  }
}
const stopServer = () => server?.kill();
process.on('exit', stopServer);

// ---- Browser -----------------------------------------------------------------------------

// One browser per width, each with a single tab: Chrome freezes background tabs, which stalls them
const launch = () =>
  puppeteer.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
    protocolTimeout: 60000,
    args: [
      '--hide-scrollbars',
      // SwiftShader so the three.js hero renders without a GPU
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
const browsers = [];

if (shots) {
  rmSync(resolve(root, '.check'), { recursive: true, force: true });
  mkdirSync(resolve(root, '.check'), { recursive: true });
}

const problems = [];
const report = (vp, path, msg) => problems.push(`[${vp}] ${path}  ${msg}`);

async function checkPage(page, vp, path) {
  const errors = [];
  const onError = (e) => errors.push(`JS error: ${e.message}`);
  const onConsole = (m) => m.type() === 'error' && errors.push(`console error: ${m.text()}`);
  const onFailed = (r) => {
    const why = r.failure()?.errorText ?? '';
    if (!why.includes('ERR_ABORTED')) errors.push(`request failed: ${r.url()} (${why})`);
  };
  const onResponse = (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()}: ${r.url()}`);
  page.on('pageerror', onError);
  page.on('console', onConsole);
  page.on('requestfailed', onFailed);
  page.on('response', onResponse);

  try {
    await page.goto(base + path, { waitUntil: 'networkidle0', timeout: 30000 });
  } catch (e) {
    report(vp, path, `did not load: ${e.message}`);
  }
  await wait(400);

  // Scroll through so reveals, lazy images and scroll effects all run
  const tag = path.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home';
  const { height, vh } = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, vh: innerHeight }));
  let i = 0;
  for (let y = 0; y < height; y += vh) {
    await page.evaluate((v) => scrollTo(0, v), y);
    await wait(shots ? 450 : 120);
    if (shots) await page.screenshot({ path: resolve(root, '.check', `${vp}-${tag}-${String(i++).padStart(2, '0')}.png`) });
  }
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await wait(300);

  const overflow = await page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const sw = document.documentElement.scrollWidth;
    if (sw <= W + 1) return null;
    const culprits = [];
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (!r.width || (r.right <= W + 1 && r.left >= -1)) continue;
      // Skip anything inside a clipping ancestor: it is cut off on purpose, not widening the page
      let clipped = false;
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        if (getComputedStyle(a).overflowX !== 'visible') {
          clipped = true;
          break;
        }
      }
      // Full-width bars just stretch to the widened page: they are the symptom, not the cause
      if (!clipped && r.right > W + 1 && r.width < sw - 1) culprits.push(el);
    }
    // Keep the innermost ones: an element that holds another culprit is only carrying it
    const inner = culprits.filter((el) => !culprits.some((o) => o !== el && el.contains(o)));
    const name = (el) => {
      const r = el.getBoundingClientRect();
      const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '';
      const text = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
      return `${el.tagName.toLowerCase()}${cls} (${Math.round(r.left)}-${Math.round(r.right)}px${text ? ` "${text}"` : ''})`;
    };
    return { sw, W, culprits: inner.slice(0, 5).map(name) };
  });
  if (overflow) {
    report(vp, path, `page is ${overflow.sw}px wide on a ${overflow.W}px screen; sticking out: ${overflow.culprits.join(', ') || 'unknown'}`);
  }

  if (vp === 'desktop' && path === '/') await checkLogoFlight(page, vp, path);

  for (const e of [...new Set(errors)]) report(vp, path, e);
  page.off('pageerror', onError);
  page.off('console', onConsole);
  page.off('requestfailed', onFailed);
  page.off('response', onResponse);
}

// The hero wordmark should land on the nav logo, and only one of the two should show at a time
async function checkLogoFlight(page, vp, path) {
  const vh = VIEWPORTS[vp].height;
  const state = () =>
    page.evaluate(() => {
      const t = document.querySelector('.hero__title');
      const n = document.querySelector('.nav__wordmark');
      if (!t || !n) return null;
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height, shown: getComputedStyle(el).visibility === 'visible' };
      };
      return { title: box(t), nav: box(n), solid: document.querySelector('.nav').classList.contains('nav--solid') };
    });

  await page.evaluate(() => scrollTo(0, 0));
  await wait(300);
  const top = await state();
  if (!top) return report(vp, path, 'logo flight: .hero__title or .nav__wordmark not found');
  if (!top.title.shown || top.nav.shown) report(vp, path, 'logo flight: at the top, the hero wordmark should show and the nav logo should not');

  await page.evaluate((y) => scrollTo(0, y), Math.floor(vh * LOGO_RUN) - 1);
  await wait(300);
  const near = await state();
  const off = Math.max(...['x', 'y', 'w', 'h'].map((k) => Math.abs(near.title[k] - near.nav[k])));
  if (off > 3) report(vp, path, `logo flight: just before docking the hero wordmark is ${Math.round(off)}px off the nav logo`);

  await page.evaluate((y) => scrollTo(0, y), Math.ceil(vh * LOGO_RUN) + 40);
  await wait(300);
  const docked = await state();
  if (docked.title.shown || !docked.nav.shown) report(vp, path, 'logo flight: after docking, the nav logo should show and the hero wordmark should not');
  if (!docked.solid) report(vp, path, 'logo flight: the nav bar should be solid once the logo has docked');
}

const started = Date.now();
try {
  await Promise.all(
    viewports.map(async (vp) => {
      const browser = await launch();
      browsers.push(browser);
      const [page] = await browser.pages();
      await page.setViewport(VIEWPORTS[vp]);
      for (const path of pages) await checkPage(page, vp, path);
    })
  );
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  stopServer();
}

for (const p of problems) console.log(p);
console.log(
  `\nChecked ${pages.length} page${pages.length === 1 ? '' : 's'} at ${viewports.join(' + ')} in ${Math.round((Date.now() - started) / 1000)}s: ` +
    `${problems.length} problem${problems.length === 1 ? '' : 's'}.` +
    (shots ? ` Screenshots in .check/` : '')
);
process.exit(problems.length ? 1 : 0);
