import { expect, type Page, test } from '@playwright/test';
import { mount, tabs } from './helpers';

/** A short scrolling box near the top holding a tall dark region, and the bar fixed at the bottom of the viewport. */
async function setUp(page: Page): Promise<void> {
  await mount(page, tabs('One', 'Two', 'Three'), { contrast: true });
  await page.evaluate(() => {
    const nav = document.querySelector<HTMLElement>('#nav')!;
    nav.style.cssText = 'position: fixed; left: 20px; right: 20px; bottom: 20px';
    const box = document.createElement('div');
    box.id = 'box';
    box.style.cssText = 'position: absolute; top: 0; left: 0; right: 0; height: 120px; overflow: auto';
    // Tall enough to reach under the bar, though the box only shows its top 120px.
    box.innerHTML = `<div data-navbar-backdrop="light" style="height: 120px"></div>
      <div id="dark" data-navbar-backdrop="dark" style="height: ${innerHeight * 2}px; background: #111"></div>`;
    document.body.append(box);
    dispatchEvent(new Event('resize'));
  });
}

const tone = (page: Page) => page.locator('#nav').getAttribute('data-lg-navbar-backdrop');

test('a dark region clipped by its scrolling box does not darken the bar', async ({ page }) => {
  await setUp(page);
  await expect.poll(() => tone(page)).toBe('light');
});

test('the same region darkens the bar once it actually shows behind it', async ({ page }) => {
  await setUp(page);
  // Let the box show everything: now the dark region really is behind the bar.
  await page.evaluate(() => {
    const box = document.querySelector<HTMLElement>('#box')!;
    box.style.height = 'auto';
    box.style.overflow = 'visible';
    dispatchEvent(new Event('resize'));
  });
  await expect.poll(() => tone(page)).toBe('dark');
});
