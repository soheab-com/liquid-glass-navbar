import { expect, test } from '@playwright/test';
import type { mountLiquidGlassNavbar as mount } from '../src/index.js';

// Blink bends the live backdrop; WebKit and Gecko bend a copy of the elements marked data-navbar-refract.
test('each engine gets refraction over a marked backdrop', async ({ page, browserName }) => {
  await page.goto('/tests/glass.html');
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  const glass = page.locator('#nav');
  if (browserName === 'chromium') {
    await expect
      .poll(() => glass.evaluate((nav) => getComputedStyle(nav, '::before').backdropFilter))
      .toContain('url(');
  } else {
    const lens = page.locator('#nav .lg-navbar__refraction-copy .lg-navbar__refraction-lens');
    await expect(lens).toHaveCount(1);
    await expect.poll(() => lens.evaluate((element) => (element as HTMLElement).style.filter)).toContain('url(');
    expect(await page.locator('#nav .lg-navbar__refraction-frost > *').count()).toBeGreaterThan(0);
  }
});

test('without a marked backdrop, copy-mode engines keep frosted glass', async ({ page, browserName }) => {
  test.skip(browserName === 'chromium', 'Blink bends the live backdrop and needs no marked sources.');
  await page.goto('/tests/glass-plain.html');
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await page.waitForTimeout(300);
  const filter = await page.locator('#nav').evaluate((nav) => getComputedStyle(nav).backdropFilter);
  expect(filter).toMatch(/blur\((?!0px)[\d.]+px\)/);
});

test('a rim over a list that scrolls keeps its copies in place, and keeps the ones it has', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'chromium', 'Blink bends the live backdrop and needs no copies.');
  await page.goto('/tests/glass-plain.html');
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await page.evaluate(async () => {
    const list = document.createElement('div');
    list.style.cssText = 'position: relative; z-index: -1';
    list.innerHTML = Array.from({ length: 80 }, (_, i) => `<p style="height: 40px; margin: 0">Row ${i}</p>`).join('');
    document.body.append(list);
    const nav = document.createElement('nav');
    nav.id = 'rim';
    nav.innerHTML = '<button type="button" aria-current="page"><span data-navbar-label>Home</span></button>';
    document.body.append(nav);
    const { mountLiquidGlassNavbar } = window as unknown as { mountLiquidGlassNavbar: typeof mount };
    const bar = mountLiquidGlassNavbar(nav, {
      position: 'bottom',
      refractionArea: 'rim',
      refractionSources: () =>
        [...list.children].filter((row) => {
          const { top, bottom } = row.getBoundingClientRect();
          const box = nav.getBoundingClientRect();
          return bottom > box.top - 60 && top < box.bottom + 60;
        }),
      refractionCopy: (row) => Object.assign(document.createElement('span'), { textContent: row.textContent }),
    });
    Object.assign(window, { bar });
  });
  const copy = page.locator('#rim .lg-navbar__refraction-copy');
  await expect.poll(() => copy.evaluate((element) => element.style.mask || element.style.webkitMask)).toContain('url(');
  await expect(copy).toHaveCSS('visibility', 'visible');
  // The middle is still the browser's own blur.
  expect(await page.locator('#rim').evaluate((nav) => getComputedStyle(nav).backdropFilter)).toMatch(
    /blur\((?!0px)[\d.]+px\)/,
  );
  const frost = page.locator('#rim .lg-navbar__refraction-frost');
  await expect(frost).toHaveCSS('filter', 'none');
  const setGlass = (glass: object) =>
    page.evaluate((glass) => (window as unknown as { bar: ReturnType<typeof mount> }).bar.setGlass(glass), glass);
  await setGlass({ blur: 10, frostedRim: true });
  await expect(frost).toHaveCSS('filter', /blur\(10px\)/);
  await expect(copy.locator('.lg-navbar__refraction-lens')).toHaveCSS('filter', /url\(/);
  await setGlass({});
  await expect(frost).toHaveCSS('filter', 'none');
  const result = await page.evaluate(async () => {
    const copies = () => [...document.querySelectorAll('#rim .lg-navbar__refraction-frost > *')];
    const before = copies();
    scrollBy(0, 40);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    (window as unknown as { bar: { refreshRefraction(options: object): void } }).bar.refreshRefraction({ keep: true });
    const rows = [...document.querySelectorAll('p')];
    const off = copies().map((copied) => {
      const row = rows.find(({ textContent }) => textContent === copied.textContent)!;
      return Math.abs(row.getBoundingClientRect().top - copied.getBoundingClientRect().top);
    });
    return { kept: copies().filter((copied) => before.includes(copied)).length, all: before.length, off };
  });
  expect(result.kept).toBeGreaterThanOrEqual(result.all - 2);
  expect(result.kept).toBeGreaterThan(0);
  expect(Math.max(...result.off)).toBeLessThan(1);
});
