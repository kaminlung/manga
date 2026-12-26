// Draws the logo and saves every icon size: node tools/icons.mjs (needs Playwright)
// The logo is an M that is also an open manga book: one solid page, one page in screentone dots.
import {writeFile} from 'node:fs/promises'; import path from 'node:path'; import {createRequire} from 'node:module';
const out = path.resolve(import.meta.dirname, '../public'), {chromium} = createRequire(import.meta.url)('playwright');
const SLOPE = 92 / 127; // how steeply the pages fall towards the spine

// Dots sit in columns that follow the slope of the page, so its edges stay clean and no dot is cut
const dots = ({step, first, small, big}) => {
  let s = '';
  for (let x = first; x <= 400 - big; x += step) {
    const t = (x - first) / (400 - big - first), r = small + (big - small) * t;
    const end = x - r >= 322 ? 382 : 358 - (x - 265) * SLOPE;
    for (let y = 137 + (392 - x) * SLOPE + big; y + r <= end + 3; y += step * SLOPE * 2) s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`;
  }
  return s;
};
const FINE = {step: 14, first: 270, small: 3.6, big: 8}, COARSE = {step: 28, first: 272.4, small: 9, big: 15.5}; // coarse is for browser tabs
const logo = (tone, zoom = 1, round = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="f" gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2="420"><stop stop-color="#fff"/><stop offset="1" stop-color="#c6c6cc"/></linearGradient><radialGradient id="b"><stop stop-color="#1d1d21"/><stop offset="1" stop-color="#09090b"/></radialGradient></defs><rect width="512" height="512" rx="${round}" fill="url(#b)"/><g fill="url(#f)" transform="translate(256 256) scale(${zoom}) translate(-256 -259)"><path stroke="url(#f)" stroke-width="16" stroke-linejoin="round" d="M120 146L247 238V346L178 296V372H120Z"/><g fill="#ececf0">${dots(tone)}</g></g></svg>`;

const big = logo(FINE), tab = logo(COARSE, 1.5, 96);
await writeFile(path.join(out, 'icon.svg'), tab + '\n');
const b = await chromium.launch(), p = await b.newPage();
for (const [name, size, svg] of [['icon-512.png', 512, big], ['icon-192.png', 192, big], ['apple-touch-icon.png', 180, big], ['icon-32.png', 32, tab]]) {
  await p.setViewportSize({width: size, height: size});
  await p.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await p.screenshot({path: path.join(out, name), omitBackground: true});
}
await b.close();
