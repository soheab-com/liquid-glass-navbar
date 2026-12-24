// Draws the icon and the banner into site/src/brand: `npm run build:brand`. Add `-- --fast` for a rough version.
// PW_CHROMIUM_PATH picks a Chromium, if Playwright's isn't there.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';

const fast = process.argv.includes('--fast');
const out = 'site/src/brand';
mkdirSync(out, { recursive: true });
const inline = (path, type) => `data:${type};base64,${readFileSync(path).toString('base64')}`;
const photo = inline('brand/photos/cliffs.webp', 'image/webp');

// The small icon is flat: the bar, with its highlight swollen over the middle tab.
writeFileSync(
  `${out}/icon.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><clipPath id="c"><rect width="512" height="512" rx="116"/></clipPath><linearGradient id="b" x2="0" y2="1"><stop stop-color="#ff8a4c"/><stop offset="1" stop-color="#b3271d"/></linearGradient><g clip-path="url(#c)"><rect width="512" height="512" fill="url(#b)"/><rect x="36" y="174" width="440" height="164" rx="82" fill="#fff3ec"/><circle cx="106" cy="256" r="27" fill="#b3271d"/><circle cx="406" cy="256" r="27" fill="#b3271d"/><circle cx="256" cy="256" r="122" fill="#7a1512"/><path d="M256 322s-72-44-72-98a39 39 0 0 1 72-24 39 39 0 0 1 72 24c0 54-72 98-72 98z" fill="#fff3ec"/></g></svg>\n`,
);

const { outputFiles } = await build({ entryPoints: ['brand/scene.js'], bundle: true, format: 'iife', write: false });
const executablePath = process.env.PW_CHROMIUM_PATH;
const browser = await chromium.launch({
  ...(executablePath && { executablePath }),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const base =
  '*{margin:0;box-sizing:border-box}html,body{width:100%;height:100%;overflow:hidden}body{position:relative;isolation:isolate;';
const colors = {
  ground: [
    [0, '#ffa566'],
    [0.36, '#e4532f'],
    [0.75, '#8d1c1c'],
    [1, '#54101a'],
  ],
};
async function shoot(width, height, scene, html, path, options = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(0);
  page.on('pageerror', (error) => console.error(error.message));
  await page.setContent(html);
  await page.addScriptTag({ content: outputFiles[0].text });
  const scale = fast ? 1 : 2;
  await page.evaluate(
    async (settings) => {
      const canvas = await window.draw(settings);
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1';
      document.body.append(canvas);
      await document.fonts.ready;
    },
    { width: width * scale, height: height * scale, passes: fast ? 4 : 32, photo, colors, ...scene },
  );
  await page.screenshot({ path, ...options });
  await page.close();
}
await shoot(
  512,
  512,
  {
    turn: [-0.18, 0.26, 0.05],
    view: [0, 0, 9],
    look: [0, 0, 0],
    fov: 24.5,
    card: { w: 2.35, h: 2.85, r: 0.46, x: 0, y: 0.2, bite: [0.36, 0.06, 0.46, 0.86] },
    bar: { tabs: ['home', 'heart', 'person'], size: 1.02, step: 0.98, at: [0, -0.5], on: 1 },
  },
  `<style>${base}}</style>`,
  `${out}/icon-512.png`,
);
const small = await browser.newPage({ viewport: { width: 180, height: 180 } });
await small.setContent(
  `<style>${base}}img{width:100%;display:block}</style><img src="${inline(`${out}/icon-512.png`, 'image/png')}">`,
);
await small.screenshot({ path: `${out}/icon-180.png` });
await small.close();
await shoot(
  1200,
  630,
  {
    turn: [-0.14, -0.32, 0.03],
    view: [0, 0, 10],
    look: [0, 0, 0],
    fov: 27,
    card: { w: 3.4, h: 3.1, r: 0.36, x: 2.15, y: 0.2, bite: [0.16, 0.04, 0.72, 0.92] },
    bar: { tabs: ['home', 'calendar', 'heart', 'person'], action: 'search', size: 0.74, step: 0.74, at: [1.56, -0.8], on: 2 },
  },
  `<style>
@font-face{font-family:Funnel;src:url(${inline('brand/fonts/funnel-display.woff2', 'font/woff2')});font-weight:300 800}
${base}color:#fff;padding:150px 0 0 66px}
h1{font:700 112px/.94 Funnel;letter-spacing:-.035em}p{font:500 34px/1.25 Funnel;margin-top:26px;color:#ffe6da}
</style><h1>Liquid<br>Glass<br>Navbar</h1><p>Slide across.</p>`,
  `${out}/social.jpg`,
  { type: 'jpeg', quality: 90 },
);
await browser.close();
