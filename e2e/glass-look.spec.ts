import { expect, type Page, test } from '@playwright/test';
import { mount, tabs } from './helpers';

/** The lens's inline transform on each of the next frames, after clicking the last tab. */
async function stretchWhileMoving(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const lens = document.querySelector<HTMLElement>('#nav .lg-navbar__lens')!;
    (document.querySelector('[data-navbar-key="six"]') as HTMLElement).click();
    const seen: string[] = [];
    for (let frame = 0; frame < 30; frame++) {
      await new Promise(requestAnimationFrame);
      seen.push(lens.style.transform);
    }
    return seen;
  });
}

const items = tabs('One', 'Two', 'Three', 'Four', 'Five', 'Six');

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the lens stretches along its path while it moves, then rounds out', async ({ page }) => {
    await mount(page, items);
    const seen = await stretchWhileMoving(page);
    const stretched = seen
      .map((transform) => /scale\(([\d.]+), ([\d.]+)\)/.exec(transform))
      .filter((match): match is RegExpExecArray => match !== null);
    // Longer along the bar and narrower across it (settling may wobble past round), never past the default 12%.
    const along = stretched.map(([, x]) => Number(x));
    expect(Math.max(...along), seen.join(' | ')).toBeGreaterThan(1);
    for (const [, x, y] of stretched) {
      expect(Number(x)).toBeLessThanOrEqual(1.12);
      expect(Math.sign(Number(x) - 1)).toBe(-Math.sign(Number(y) - 1));
    }
    await expect.poll(() => page.locator('#nav .lg-navbar__lens').evaluate((lens) => lens.style.transform)).toBe('');
  });

  test('lens.stretch: 0 keeps it round', async ({ page }) => {
    await mount(page, items, { lens: { stretch: 0 } });
    expect((await stretchWhileMoving(page)).every((transform) => transform === '')).toBe(true);
  });

  test('setLens rejects a stretch out of range', async ({ page }) => {
    await mount(page, items);
    const message = await page.evaluate(() => {
      try {
        (window as unknown as { bar: { setLens(options: object): void } }).bar.setLens({ stretch: 2 });
        return '';
      } catch (error) {
        return (error as Error).message;
      }
    });
    expect(message).toContain('stretch');
  });
});

test('with Reduce Motion the lens never stretches', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, items);
  expect((await stretchWhileMoving(page)).every((transform) => transform === '')).toBe(true);
});

test('each piece of glass gets one lit rim above its tint, removed on destroy', async ({ page }) => {
  await mount(
    page,
    `<div data-navbar-section>${tabs('One', 'Two')}</div><div data-navbar-section>${tabs('Three')}</div>`,
  );
  const rims = page.locator('#nav .lg-navbar__rim');
  await expect(rims).toHaveCount(2);
  for (const rim of await rims.all()) {
    expect(await rim.evaluate((element) => element.parentElement?.matches('[data-navbar-section]'))).toBe(true);
    expect(await rim.evaluate((element) => getComputedStyle(element).zIndex)).toBe('1');
    expect(await rim.getAttribute('aria-hidden')).toBe('true');
  }
  await page.evaluate(() => (window as unknown as { bar: { destroy(): void } }).bar.destroy());
  await expect(rims).toHaveCount(0);
});
