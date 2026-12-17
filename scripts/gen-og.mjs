// Renders every page's link preview picture (the image Discord, Reddit, X, Facebook and others show
// under a pasted link) into public/img/og/<name>.jpg, 1200x630, in headless Chrome: the page's
// picture, the LoreRim wordmark, and the page's title and description in the site's own type.
// The pages, titles and pictures come from scripts/pages.mjs.
//
//   npm run gen:og                       every page
//   npm run gen:og -- --only guides-world-food,home   just these (file names without .jpg)
//
// Run it after adding a page or changing a title, description or picture; commit the pictures.
// Needs Chrome (or CHROME_PATH), like check:site.
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';
import { PAGES, ogName } from './pages.mjs';

const root = resolve(import.meta.dirname, '..');
const out = resolve(root, 'public/img/og');
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? null : process.argv[i + 1];
};
const only = arg('--only')?.split(',');

const dataUrl = (file, type) => `data:${type};base64,${readFileSync(resolve(root, file)).toString('base64')}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const font = dataUrl('node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2', 'font/woff2');
const wordmark = dataUrl('public/img/wordmark.webp', 'image/webp');

const html = (p) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  @font-face { font-family: Jost; src: url(${font}) format('woff2'); font-weight: 100 900; }
  * { margin: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; background: #131315; overflow: hidden; }
  body { position: relative; font-family: Jost, sans-serif; color: #ebebeb; }
  .bg { position: absolute; inset: 0; background: url(${dataUrl(`public/${p.bg}`, 'image/webp')}) center / cover; }
  /* the picture behind the text, blurred, so busy screenshots (menus, writing) do not fight it */
  .soften { position: absolute; inset: 0; backdrop-filter: blur(7px); mask-image: linear-gradient(90deg, #000 52%, transparent 74%); }
  .shade { position: absolute; inset: 0; background:
      linear-gradient(90deg, rgba(19,19,21,.96) 0%, rgba(19,19,21,.9) 45%, rgba(19,19,21,.4) 75%, rgba(19,19,21,.15) 100%),
      linear-gradient(0deg, rgba(19,19,21,.75) 0%, rgba(19,19,21,0) 35%); }
  .frame { position: absolute; inset: 28px; border: 1px solid rgba(118,133,141,.5); }
  .text { position: absolute; left: 76px; top: 70px; bottom: 70px; width: 700px; display: flex; flex-direction: column; }
  .mark { height: 54px; width: auto; align-self: flex-start; }
  .body { margin-top: auto; margin-bottom: auto; }
  .kicker { color: #ffcc99; font-size: 21px; font-weight: 500; letter-spacing: .2em; text-transform: uppercase; }
  .rule { width: 64px; height: 1px; background: #ffcc99; margin: 22px 0 20px; opacity: .7; }
  h1 { font-size: ${p.share.length > 18 ? 68 : 84}px; font-weight: 500; line-height: 1.02; letter-spacing: -.01em; text-wrap: balance; }
  .big { width: 560px; height: auto; display: block; }
  p { margin-top: 22px; font-size: 25px; line-height: 1.4; color: #c3c6c9; font-weight: 400;
      text-wrap: pretty; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; max-width: 640px; }
  .foot { color: #808080; font-size: 18px; letter-spacing: .24em; text-transform: uppercase; }
</style></head><body>
  <div class="bg"></div><div class="soften"></div><div class="shade"></div><div class="frame"></div>
  <div class="text">
    ${p.dir ? `<img class="mark" src="${wordmark}" alt="">` : ''}
    <div class="body">
      <div class="kicker">${esc(p.kicker)}</div>
      <div class="rule"></div>
      ${p.dir ? `<h1>${esc(p.share)}</h1>` : `<img class="big" src="${wordmark}" alt="">`}
      <p>${esc(p.desc)}</p>
    </div>
    <div class="foot">lorerim.com</div>
  </div>
</body></html>`;

mkdirSync(out, { recursive: true });
const pages = PAGES.filter((p) => !only || only.includes(ogName(p.dir)));
if (!only) {
  // pictures of pages that no longer exist
  const names = new Set(PAGES.map((p) => `${ogName(p.dir)}.jpg`));
  for (const f of readdirSync(out)) if (!names.has(f)) rmSync(resolve(out, f)), console.log(`removed img/og/${f}`);
}

const browser = await puppeteer.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
});
try {
  const tab = await browser.newPage();
  await tab.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  for (const p of pages) {
    await tab.setContent(html(p), { waitUntil: 'load' });
    await tab.evaluate(() => document.fonts.ready);
    const file = resolve(out, `${ogName(p.dir)}.jpg`);
    await tab.screenshot({ path: file, type: 'jpeg', quality: 86 });
    console.log(`img/og/${ogName(p.dir)}.jpg`);
  }
} finally {
  await browser.close();
}
