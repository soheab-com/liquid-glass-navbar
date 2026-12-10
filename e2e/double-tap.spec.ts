import { expect, type Page, test } from '@playwright/test';
import { mount, tab } from './helpers';

const markup = tab('One', 'aria-current="page"') + tab('Two') + tab('Three');

async function scrolledDown(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.body.style.minHeight = '5000px';
    scrollTo(0, 2000);
  });
}

const scrollTop = (page: Page) => page.evaluate(() => scrollY);

test('a double tap scrolls back to the top by default', async ({ page }) => {
  await mount(page, markup);
  await scrolledDown(page);
  await page.locator('[data-navbar-key="two"]').click();
  await page.locator('[data-navbar-key="two"]').click();
  await expect.poll(() => scrollTop(page)).toBe(0);
});

test('two taps on different items or far apart do nothing', async ({ page }) => {
  await mount(page, markup);
  await scrolledDown(page);
  await page.locator('[data-navbar-key="two"]').click();
  await page.locator('[data-navbar-key="three"]').click();
  await page.waitForTimeout(400);
  await page.locator('[data-navbar-key="three"]').click();
  await page.waitForTimeout(300);
  expect(await scrollTop(page)).toBe(2000);
});

async function remount(page: Page, markup: string, options: string): Promise<void> {
  await page.evaluate(
    ({ markup, options }) => {
      (window as unknown as { bar: { destroy(): void } }).bar.destroy();
      const nav = document.querySelector('#nav')!;
      nav.outerHTML = `<nav id="nav" aria-label="Test">${markup}</nav>`;
      window.calls = [];
      const record = (name: string) => (item: HTMLElement) => window.calls.push([name, item.dataset.navbarKey]);
      // biome-ignore lint/security/noGlobalEval: test-only, builds options with functions from a string
      const extra = eval(`(${options})`)(record);
      (window as unknown as { bar: unknown }).bar = window.lg.mountLiquidGlassNavbar(document.querySelector('#nav')!, {
        position: 'bottom',
        ...extra,
      });
    },
    { markup, options },
  );
}

test('doubleTap.action runs for every item', async ({ page }) => {
  await mount(page, markup);
  await remount(page, markup, '(r) => ({ doubleTap: { action: r("global") } })');
  await scrolledDown(page);
  await page.locator('[data-navbar-key="one"]').dblclick();
  await page.locator('[data-navbar-key="three"]').dblclick();
  await page.waitForTimeout(300);
  expect(await scrollTop(page)).toBe(2000);
  expect(await page.evaluate(() => window.calls)).toEqual([
    ['global', 'one'],
    ['global', 'three'],
  ]);
});

test('data-navbar-double-tap overrides the action per item', async ({ page }) => {
  const items =
    tab('One', 'aria-current="page" data-navbar-double-tap="search"') +
    tab('Two', 'data-navbar-double-tap="none"') +
    tab('Three', 'data-navbar-double-tap="top"');
  await mount(page, markup);
  await remount(page, items, '(r) => ({ onItemDoubleTap: r("item"), doubleTap: { action: r("global") } })');
  await scrolledDown(page);
  await page.locator('[data-navbar-key="one"]').dblclick();
  await page.locator('[data-navbar-key="two"]').dblclick();
  await page.waitForTimeout(300);
  expect(await scrollTop(page)).toBe(2000);
  expect(await page.evaluate(() => window.calls)).toEqual([['item', 'one']]);
  await page.locator('[data-navbar-key="three"]').dblclick();
  await expect.poll(() => scrollTop(page)).toBe(0);
});

test('doubleTap: false turns it off', async ({ page }) => {
  await mount(page, markup);
  await remount(page, markup, '() => ({ doubleTap: false })');
  await scrolledDown(page);
  await page.locator('[data-navbar-key="one"]').dblclick();
  await page.waitForTimeout(300);
  expect(await scrollTop(page)).toBe(2000);
});
