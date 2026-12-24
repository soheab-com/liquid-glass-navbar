import { expect, test } from '@playwright/test';
import { mount, tabs } from './helpers.js';

test('scroll overflow keeps tabs reachable by keyboard and wheel', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 320 });
  await mount(page, tabs(...Array.from({ length: 14 }, (_, index) => `Tab ${index + 1}`)), {
    position: 'right',
    overflow: 'scroll',
  });
  const nav = page.locator('#nav');
  await expect(nav.getByRole('button')).toHaveCount(14);
  await expect(nav.locator('.lg-navbar__more')).toHaveCount(0);
  await nav.getByRole('button', { name: 'Tab 1', exact: true }).focus();
  await page.keyboard.press('End');
  await expect(nav.getByRole('button', { name: 'Tab 14', exact: true })).toBeFocused();
  await expect.poll(() => nav.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await nav.hover();
  // Firefox scrolls at most one page per turn of the wheel.
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, -1000);
      return nav.evaluate((element) => element.scrollTop);
    })
    .toBe(0);
});
