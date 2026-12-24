import { expect, type Page, test } from '@playwright/test';
import { mount, tabs } from './helpers';

/** The rim's bend, as opposed to its reflection. */
const bendImage = '.lg-navbar__refraction-assets filter:not([id$=mirror]) feImage';
const items = tabs('One', 'Two', 'Three', 'Four');
const frames = (page: Page, count: number) =>
  page.evaluate(async (count) => {
    for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
  }, count);

/** Counts calls to a method from now on, as `window.counted`. */
const count = (page: Page, target: 'hitTests' | 'encodedMaps') =>
  page.evaluate((target) => {
    const counter = window as unknown as { counted: number };
    counter.counted = 0;
    if (target === 'hitTests') {
      const original = document.elementsFromPoint;
      document.elementsFromPoint = (...args) => {
        counter.counted++;
        return original.apply(document, args);
      };
    } else {
      const original = HTMLCanvasElement.prototype.toDataURL;
      HTMLCanvasElement.prototype.toDataURL = function (...args) {
        counter.counted++;
        return original.apply(this, args);
      };
    }
  }, target);
const counted = (page: Page) => page.evaluate(() => (window as unknown as { counted: number }).counted);

/** Text filling the page from `top` down, behind the bar. */
const fillPage = (page: Page, top: number) =>
  page.evaluate((top) => {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="text" style="position:absolute;left:0;right:0;top:${top}px;height:3000px;overflow:hidden">${'Words behind the glass. '.repeat(2500)}</div>`,
    );
  }, top);

test('scrolling samples what is behind the glass a few times a second, and once more at the end', async ({
  page,
  browserName,
}) => {
  await mount(page, items);
  await fillPage(page, 1500);
  await count(page, 'hitTests');
  const elapsed = await page.evaluate(async () => {
    const start = performance.now();
    for (let i = 1; i <= 40; i++) {
      scrollTo({ top: i * 45, behavior: 'instant' });
      await new Promise(requestAnimationFrame);
    }
    return performance.now() - start;
  });
  // 21 points per look and at most one look per 150 ms. Where the surroundings can't be mirrored, a look also takes
  // up to 20 points around the glass.
  const points = browserName === 'chromium' ? 21 : 41;
  expect(await counted(page)).toBeLessThanOrEqual(points * (Math.ceil(elapsed / 150) + 1));
  await expect(page.locator('#nav')).toHaveClass(/lg-navbar__glass--busy/);
});

test('a bar that is off screen is not sampled', async ({ page }) => {
  await mount(page, items);
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('#nav')!.style.cssText += 'position:absolute;top:0;bottom:auto';
    document.body.style.minHeight = '5000px';
    scrollTo({ top: 1200, behavior: 'instant' });
  });
  await page.waitForTimeout(400);
  await count(page, 'hitTests');
  await page.evaluate(() => scrollTo({ top: 1800, behavior: 'instant' }));
  await page.waitForTimeout(400);
  expect(await counted(page)).toBe(0);
});

test('a resizing bar stretches one map and draws an exact one when it settles', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Blink bends the live backdrop, with a filter in pixels.');
  await mount(page, items);
  await expect.poll(() => page.locator(bendImage).count()).toBe(1);
  await page.waitForTimeout(200);
  await count(page, 'encodedMaps');
  await page.evaluate(async () => {
    const label = document.querySelector<HTMLElement>('#nav [data-navbar-label]')!;
    for (let i = 1; i <= 30; i++) {
      label.style.paddingInline = `${i}px`;
      await new Promise(requestAnimationFrame);
    }
  });
  // Each exact drawing takes two maps: the bend and the reflection.
  expect(await counted(page)).toBeLessThanOrEqual(6);
  await page.waitForTimeout(400);
  const [image, nav] = await page.evaluate(() => [
    document.querySelector('.lg-navbar__refraction-assets filter:not([id$=mirror]) feImage')!.getAttribute('width'),
    String(document.querySelector<HTMLElement>('#nav')!.offsetWidth),
  ]);
  expect(image).toBe(nav);
});

test('quality: reduced bends in one pass and keeps the dragged lens from sampling the page', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Only Blink splits the colours of the live backdrop.');
  const passes = page.locator('.lg-navbar__refraction-assets filter:not([id$=mirror]) feDisplacementMap');
  const lensFilter = () =>
    page.locator('#nav').evaluate((nav) => {
      nav.classList.add('lg-navbar--dragging');
      const filter = getComputedStyle(nav.querySelector('.lg-navbar__lens')!).backdropFilter;
      nav.classList.remove('lg-navbar--dragging');
      return filter;
    });
  await mount(page, items, { quality: 'full' });
  await expect(passes).toHaveCount(3);
  expect(await lensFilter()).toContain('blur');
  await page.evaluate(() => (window as unknown as { bar: { destroy(): void } }).bar.destroy());
  await mount(page, items, { quality: 'reduced' });
  await expect(passes).toHaveCount(1);
  expect(await lensFilter()).toBe('none');
});

test('quality: auto reduces the glass on a device with little memory', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { value: 2, configurable: true }));
  await mount(page, items);
  await expect(page.locator('#nav')).toHaveClass(/lg-navbar--reduced/);
});

test('a copied fixed backdrop stays put while the page scrolls under a fixed bar', async ({ page }) => {
  // Bend a copy in every engine, as Safari and Firefox do.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgentData', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'userAgent', { value: 'Copy mode', configurable: true });
  });
  await page.goto('/tests/glass.html');
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await page.evaluate(() => {
    document.body.style.minHeight = '4000px';
  });
  const lens = page.locator('#nav .lg-navbar__refraction-lens');
  const filter = () => lens.evaluate((element) => (element as HTMLElement).style.filter);
  await expect.poll(filter).toContain('url(');
  await page.waitForTimeout(500);
  const before = await filter();
  const seen = new Set<string>();
  for (let i = 1; i <= 5; i++) {
    await page.evaluate((i) => scrollTo({ top: i * 60, behavior: 'instant' }), i);
    await frames(page, 2);
    seen.add(await filter());
  }
  expect([...seen]).toEqual([before]);
});
