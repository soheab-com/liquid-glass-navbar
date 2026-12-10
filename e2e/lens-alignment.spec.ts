import { expect, type Page, test } from '@playwright/test';
import { mount, tab, tabs } from './helpers';

type Fit = { dx: number; dy: number; labelOut: number; settled: boolean };

/** How far the resting lens sits from the current item's centre, and how far its label pokes out of the lens. */
const measureFit = (page: Page): Promise<Fit> =>
  page.locator('#nav').evaluate((nav): Fit => {
    const lens = nav.querySelector<HTMLElement>('.lg-navbar__lens')!;
    const item = nav.querySelector('[aria-current="page"]')!;
    const a = lens.getBoundingClientRect();
    const b = item.getBoundingClientRect();
    const label = item.querySelector('[data-navbar-label]')?.getBoundingClientRect();
    const showing =
      label && label.width > 0 && getComputedStyle(item.querySelector('[data-navbar-label]')!).opacity !== '0';
    return {
      dx: Math.abs(a.left + a.width / 2 - (b.left + b.width / 2)),
      dy: Math.abs(a.top + a.height / 2 - (b.top + b.height / 2)),
      labelOut: showing ? Math.max(0, a.left - label.left, label.right - a.right) : 0,
      settled: !lens.style.scale && !lens.style.transform && !nav.className.includes('--compacting'),
    };
  });

async function expectFitted(page: Page): Promise<void> {
  await expect
    .poll(async () => {
      const f = await measureFit(page);
      return f.settled && f.dx <= 0.5 && f.dy <= 0.5 && f.labelOut <= 0.5 ? 'fitted' : JSON.stringify(f);
    })
    .toBe('fitted');
}

const labels = ['Home', 'Schedule', 'Interaction', 'Map', 'Saved'];

for (const position of ['top', 'bottom'] as const) {
  test(`${position} bar: the lens is centred on each item it moves to`, async ({ page }) => {
    await mount(page, tabs(...labels), { position });
    for (const label of labels) {
      await page.locator(`[data-navbar-key="${label.toLowerCase()}"]`).click();
      await expectFitted(page);
    }
  });
}

test('the lens follows when the current label changes length', async ({ page }) => {
  await mount(page, tabs(...labels));
  await page.locator('[data-navbar-key="map"]').click();
  await expectFitted(page);
  await page.evaluate(() => {
    document.querySelector('[data-navbar-key="map"] [data-navbar-label]')!.textContent = 'A much longer map label';
  });
  await expectFitted(page);
  await page.evaluate(() => {
    document.querySelector('[data-navbar-key="home"] [data-navbar-label]')!.textContent = 'H';
  });
  await expectFitted(page);
});

test('the lens follows when the font changes size', async ({ page }) => {
  await mount(page, tabs(...labels));
  await page.locator('[data-navbar-key="schedule"]').click();
  await expectFitted(page);
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('#nav')!.style.fontSize = '19px';
  });
  await expectFitted(page);
});

test('the lens refits after compacting and back', async ({ page }) => {
  await mount(page, tabs(...labels));
  await page.locator('[data-navbar-key="interaction"]').click();
  await expectFitted(page);
  await page.evaluate(() => (window as unknown as { bar: { setCompact(c: boolean): void } }).bar.setCompact(true));
  await expectFitted(page);
  await page.evaluate(() => (window as unknown as { bar: { setCompact(c: boolean): void } }).bar.setCompact(false));
  await expectFitted(page);
});

test('the lens refits after the viewport resizes', async ({ page }) => {
  await mount(page, tabs(...labels), { equalWidth: true });
  await page.locator('[data-navbar-key="saved"]').click();
  await expectFitted(page);
  await page.setViewportSize({ width: 420, height: 800 });
  await expectFitted(page);
  await page.setViewportSize({ width: 1100, height: 800 });
  await expectFitted(page);
});

test('the lens fits in a side bar', async ({ page }) => {
  await mount(page, tabs(...labels), { position: 'left' });
  for (const label of ['schedule', 'saved']) {
    await page.locator(`[data-navbar-key="${label}"]`).click();
    await expectFitted(page);
  }
});

test('the lens fits on each row of a multi-row bar', async ({ page }) => {
  const markup =
    tab('Home', 'aria-current="page"') +
    tab('Schedule') +
    tab('Map', 'data-navbar-row="2"') +
    tab('Saved', 'data-navbar-row="2"');
  await mount(page, markup, { layout: 'rows' });
  for (const label of ['map', 'schedule', 'saved']) {
    await page.locator(`[data-navbar-key="${label}"]`).click();
    await expectFitted(page);
  }
});

test('the lens fits with items in More', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await mount(page, tabs(...labels, 'Profile', 'Settings', 'Help'), { overflow: true });
  await page.locator('#nav > button:not(.lg-navbar__more)').nth(1).click();
  await expectFitted(page);
});
