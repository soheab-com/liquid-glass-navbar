import { expect, type Page, test } from '@playwright/test';
import { mount, tabs } from './helpers';

const items = tabs('One', 'Two', 'Three');
const scaleX = (page: Page) =>
  page.locator('#nav .lg-navbar__lens').evaluate((lens) => Number((lens.style.scale || '1').split(' ')[0]));

async function pressAt(page: Page, key: string): Promise<void> {
  const box = (await page.locator(`[data-navbar-key="${key}"]`).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
}

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the lens springs up to its press zoom and back down', async ({ page }) => {
    await mount(page, items);
    await pressAt(page, 'one');
    await expect.poll(() => scaleX(page)).toBeCloseTo(1.08, 2);
    await page.mouse.up();
    await expect.poll(() => page.locator('#nav .lg-navbar__lens').evaluate((lens) => lens.style.scale)).toBe('');
  });

  test('releasing mid-zoom turns round from where it is instead of jumping', async ({ page }) => {
    await mount(page, items);
    await pressAt(page, 'one');
    await page.waitForTimeout(50);
    const mid = await scaleX(page);
    expect(mid).toBeGreaterThan(1);
    await page.mouse.up();
    const after = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const lens = document.querySelector<HTMLElement>('#nav .lg-navbar__lens')!;
      return Number((lens.style.scale || '1').split(' ')[0]);
    });
    // One frame after release it is still near where it was, not snapped back to 1.
    expect(after).toBeGreaterThan(1 + (mid - 1) * 0.3);
  });
});

test('with Reduce Motion the lens keeps its size when pressed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, items);
  await pressAt(page, 'one');
  await page.waitForTimeout(200);
  expect(await scaleX(page)).toBe(1);
  await page.mouse.up();
});
