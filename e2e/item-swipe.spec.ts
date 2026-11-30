import { expect, type Page, test } from '@playwright/test';
import { calls, current, drag, expectLensOn, mount, tab } from './helpers';

const jump = '[data-navbar-key="bottom"]';
// The Top/Bottom control from the docs: an action that a tap, a lens release or Enter follows, plus its own swipe.
const markup = (swipe = 'data-navbar-item-swipe') =>
  tab('One', 'aria-current="page"') + tab('Two') + tab('Three') + tab('Bottom', `data-navbar-action ${swipe}`);

/** Records clicks that get past the navbar to the page, as an app's own listeners would see them. */
async function watchClicks(page: Page): Promise<void> {
  await page.evaluate(() =>
    document.addEventListener('click', (event) => {
      const item = (event.target as Element).closest('[data-navbar-key]');
      window.calls.push(['click', item?.getAttribute('data-navbar-key') ?? null]);
    }),
  );
}

/** Presses on an item's centre, moves by (dx, dy) in steps and releases. */
async function swipe(page: Page, selector: string, dx: number, dy: number): Promise<void> {
  const box = (await page.locator(selector).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 10 });
  await page.mouse.up();
}

/** Calls that matter for these tests, ignoring layout reports. */
const reported = (page: Page) =>
  page.evaluate(() =>
    window.calls.filter(([name]) => ['select', 'action', 'itemSwipe', 'click'].includes(name as string)),
  );

for (const position of ['top', 'bottom'] as const) {
  test.describe(`a ${position} bar`, () => {
    test.beforeEach(async ({ page }) => {
      await mount(page, markup(), { position });
      await watchClicks(page);
    });

    test('a tap follows the item once and keeps the selected tab', async ({ page }) => {
      await page.locator(jump).click();
      expect(await reported(page)).toEqual([
        ['action', 'Bottom'],
        ['click', 'bottom'],
      ]);
      await expect(current(page)).toHaveText('One');
    });

    // 38px clears the 30px threshold and stays inside the viewport, where Firefox still delivers mouse moves.
    for (const [direction, dy] of [
      ['up', -38],
      ['down', 38],
    ] as const) {
      test(`a swipe ${direction} reports ${direction} and swallows the click`, async ({ page }) => {
        await swipe(page, jump, 0, dy);
        expect(await reported(page)).toEqual([['itemSwipe', 'Bottom', direction]]);
        await expect(current(page)).toHaveText('One');
        await expectLensOn(page, '[data-navbar-key="one"]');
      });
    }
  });
}

test('a short swipe is not reported', async ({ page }) => {
  await mount(page, markup());
  await watchClicks(page);
  await swipe(page, jump, 0, -20);
  expect(await calls(page, 'itemSwipe')).toEqual([]);
  expect(await calls(page, 'action')).toEqual([]);
});

test('a diagonal swipe reports nothing and selects nothing', async ({ page }) => {
  await mount(page, markup());
  await watchClicks(page);
  // More across the bar than along it, so it doesn't drag the lens, but not clearly enough to be a swipe.
  await swipe(page, jump, -45, -55);
  expect(await reported(page)).toEqual([]);
  await expect(current(page)).toHaveText('One');
});

test('a cancelled swipe reports nothing', async ({ page }) => {
  await mount(page, markup());
  await watchClicks(page);
  await page.locator(jump).evaluate((item) => {
    const box = item.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const init = { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, button: 0 };
    item.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: x, clientY: y }));
    for (let step = 1; step <= 6; step++)
      item.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: x, clientY: y - step * 12 }));
    item.dispatchEvent(new PointerEvent('pointercancel', { ...init, clientX: x, clientY: y - 72 }));
  });
  expect(await reported(page)).toEqual([]);
});

test('a swipe in a direction the item does not list is ignored', async ({ page }) => {
  await mount(page, markup('data-navbar-item-swipe="up"'));
  await watchClicks(page);
  await swipe(page, jump, 0, 38);
  expect(await reported(page)).toEqual([]);
  await swipe(page, jump, 0, -38);
  expect(await reported(page)).toEqual([['itemSwipe', 'Bottom', 'up']]);
});

test('releasing the lens on the item follows it without changing the selected tab', async ({ page }) => {
  await mount(page, markup());
  await drag(page, '[data-navbar-key="one"]', jump);
  expect(await reported(page)).toEqual([['action', 'Bottom']]);
  await expect(current(page)).toHaveText('One');
  await expectLensOn(page, '[data-navbar-key="one"]');
});

test('dragging along the bar from the item still moves the lens', async ({ page }) => {
  await mount(page, markup());
  await drag(page, jump, '[data-navbar-key="two"]');
  expect(await reported(page)).toEqual([['select', 'Two']]);
  await expect(current(page)).toHaveText('Two');
  await expectLensOn(page, '[data-navbar-key="two"]');
});

test('an item without data-navbar-item-swipe reports no swipe and keeps native scrolling', async ({ page }) => {
  await mount(page, markup());
  await watchClicks(page);
  await swipe(page, '[data-navbar-key="two"]', 0, -38);
  expect(await calls(page, 'itemSwipe')).toEqual([]);
  expect(await calls(page, 'action')).toEqual([]);
  const touchAction = (selector: string) =>
    page.locator(selector).evaluate((item) => getComputedStyle(item).touchAction);
  expect(await page.locator('#nav').evaluate((nav) => getComputedStyle(nav).touchAction)).toBe('pan-y');
  expect(await touchAction('[data-navbar-key="two"]')).toBe('auto');
  expect(await touchAction(jump)).toBe('none');
});

test('without data-navbar-item-swipe, the same action ignores swipes', async ({ page }) => {
  await mount(page, markup(''));
  await swipe(page, jump, 0, -38);
  expect(await calls(page, 'itemSwipe')).toEqual([]);
});

test('an item that opts out of lens drags can still be swiped', async ({ page }) => {
  await mount(page, markup('data-navbar-item-swipe data-navbar-no-swipe'));
  await swipe(page, jump, 0, -38);
  expect(await calls(page, 'itemSwipe')).toEqual([['itemSwipe', 'Bottom', 'up']]);
  await page.locator(jump).click();
  expect(await calls(page, 'action')).toEqual([['action', 'Bottom']]);
});

for (const key of ['Enter', ' ']) {
  test(`${key === ' ' ? 'Space' : key} follows the item`, async ({ page }) => {
    await mount(page, markup());
    await page.locator(jump).focus();
    await page.keyboard.press(key);
    expect(await reported(page)).toEqual([['action', 'Bottom']]);
    await expect(current(page)).toHaveText('One');
  });
}

test('a swipe on a link item neither navigates nor clicks', async ({ page }) => {
  await mount(
    page,
    tab('One', 'aria-current="page"') +
      tab('Two') +
      '<a href="#end" data-navbar-key="bottom" data-navbar-action data-navbar-item-swipe><span data-navbar-label>Bottom</span></a>',
  );
  await watchClicks(page);
  await swipe(page, jump, 0, -38);
  expect(await reported(page)).toEqual([['itemSwipe', 'Bottom', 'up']]);
  expect(await page.evaluate(() => location.hash)).toBe('');
});

test('in a side bar, swipes across it report left and right, and along it drag the lens', async ({ page }) => {
  await mount(page, markup(), { position: 'left' });
  await swipe(page, jump, 60, 0);
  expect(await reported(page)).toEqual([['itemSwipe', 'Bottom', 'right']]);
  await drag(page, jump, '[data-navbar-key="two"]');
  expect(await reported(page)).toEqual([
    ['itemSwipe', 'Bottom', 'right'],
    ['select', 'Two'],
  ]);
});

test('a touch swipe on the item is not taken by page scrolling, while other items still scroll', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Touch input goes through the Chrome DevTools Protocol');
  await mount(page, markup());
  const cdp = await page.context().newCDPSession(page);
  const touchSwipe = async (selector: string) => {
    const box = (await page.locator(selector).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 8; step++)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - step * 15 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await touchSwipe(jump);
  expect(await calls(page, 'itemSwipe')).toEqual([['itemSwipe', 'Bottom', 'up']]);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await touchSwipe('[data-navbar-key="two"]');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(await calls(page, 'itemSwipe')).toEqual([['itemSwipe', 'Bottom', 'up']]);
  expect(await calls(page, 'action')).toEqual([]);
});

/** Presses on the item, waits `rest` ms, then moves up 38px in steps `pause` ms apart and releases. */
async function timedSwipe(page: Page, rest: number, pause: number): Promise<void> {
  const box = (await page.locator(jump).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  if (rest) await page.waitForTimeout(rest);
  for (let step = 1; step <= 6; step++) {
    await page.mouse.move(x, y - (38 * step) / 6);
    if (pause) await page.waitForTimeout(pause);
  }
  await page.mouse.up();
}

test('itemSwipe.distance sets how far a swipe must travel', async ({ page }) => {
  await mount(page, markup(), { itemSwipe: { distance: 60 } });
  await swipe(page, jump, 0, -38);
  expect(await calls(page, 'itemSwipe')).toEqual([]);
});

test('itemSwipe.ratio sets how clear the direction must be', async ({ page }) => {
  await mount(page, markup(), { itemSwipe: { ratio: 1 } });
  // Across 38, along 30: diagonal under the default 1.5, a swipe with a ratio of 1.
  await swipe(page, jump, -30, -38);
  expect(await calls(page, 'itemSwipe')).toEqual([['itemSwipe', 'Bottom', 'up']]);
});

test('a swipe slower than itemSwipe.duration reports nothing', async ({ page }) => {
  await mount(page, markup(), { itemSwipe: { duration: 300 } });
  await timedSwipe(page, 0, 120);
  expect(await calls(page, 'itemSwipe')).toEqual([]);
  await timedSwipe(page, 0, 0);
  expect(await calls(page, 'itemSwipe')).toEqual([['itemSwipe', 'Bottom', 'up']]);
});

test('by default an ordinary, unhurried swipe counts', async ({ page }) => {
  await mount(page, markup());
  await timedSwipe(page, 0, 60);
  expect(await calls(page, 'itemSwipe')).toEqual([['itemSwipe', 'Bottom', 'up']]);
});

test('itemSwipe.delay needs the finger to rest before it moves', async ({ page }) => {
  await mount(page, markup(), { itemSwipe: { delay: 300 } });
  await timedSwipe(page, 0, 0);
  expect(await calls(page, 'itemSwipe')).toEqual([]);
  expect(await calls(page, 'action')).toEqual([]);
  await timedSwipe(page, 450, 0);
  expect(await calls(page, 'itemSwipe')).toEqual([['itemSwipe', 'Bottom', 'up']]);
});

/** Presses on the item and moves `dy` without releasing. */
async function hold(page: Page, dy: number): Promise<void> {
  const box = (await page.locator(jump).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + dy, { steps: 8 });
}

test('onItemSwipeProgress follows the swipe, says when it would count, and ends with null', async ({ page }) => {
  await mount(page, markup());
  await hold(page, -15);
  let progress = (await calls(page, 'itemSwipeProgress')).map((call) => call[2] as Record<string, unknown>);
  expect(progress.length).toBeGreaterThan(0);
  expect(progress.at(-1)).toMatchObject({ direction: 'up', ready: false });
  expect(progress.at(-1)!.progress as number).toBeLessThan(1);
  await page.mouse.move(
    ...(await (async () => {
      const box = (await page.locator(jump).boundingBox())!;
      return [box.x + box.width / 2, box.y + box.height / 2 - 38] as const;
    })()),
  );
  progress = (await calls(page, 'itemSwipeProgress')).map((call) => call[2] as Record<string, unknown>);
  expect(progress.at(-1)).toMatchObject({ direction: 'up', progress: 1, ready: true });
  await page.mouse.up();
  const all = await calls(page, 'itemSwipeProgress');
  expect(all.at(-1)).toEqual(['itemSwipeProgress', 'Bottom', null]);
  expect(await calls(page, 'itemSwipe')).toEqual([['itemSwipe', 'Bottom', 'up']]);
});

test('a direction the item does not list is never ready', async ({ page }) => {
  await mount(page, markup('data-navbar-item-swipe="up"'));
  await hold(page, 38);
  const last = (await calls(page, 'itemSwipeProgress')).at(-1)![2];
  expect(last).toMatchObject({ direction: 'down', ready: false });
  await page.mouse.up();
});

test('itemSwipe.indicator shows an arrow while swiping and lights it once it would count', async ({ page }) => {
  await mount(page, markup(), { itemSwipe: { indicator: true } });
  const hint = page.locator('#nav .lg-navbar__swipe-hint');
  await hold(page, -15);
  await expect(hint).toHaveClass(/lg-navbar__swipe-hint--on/);
  await expect(hint).not.toHaveClass(/--ready/);
  const box = (await page.locator(jump).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 38);
  await expect(hint).toHaveClass(/lg-navbar__swipe-hint--ready/);
  // It points up from the item: its bottom sits above the item's top edge.
  const arrow = (await hint.boundingBox())!;
  expect(arrow.y + arrow.height).toBeLessThanOrEqual(box.y + 1);
  expect(Math.abs(arrow.x + arrow.width / 2 - (box.x + box.width / 2))).toBeLessThan(3);
  await page.mouse.up();
  await expect(hint).not.toHaveClass(/--on/);
});

test('without itemSwipe.indicator no arrow is drawn', async ({ page }) => {
  await mount(page, markup());
  await hold(page, -38);
  await expect(page.locator('#nav .lg-navbar__swipe-hint')).toHaveCount(0);
  await page.mouse.up();
});

test('an item that lists left and right reports sideways swipes in a bottom bar instead of dragging the lens', async ({
  page,
}) => {
  await mount(page, markup('data-navbar-item-swipe="left right"'));
  await swipe(page, jump, -45, 0);
  await swipe(page, jump, 45, 0);
  expect(await reported(page)).toEqual([
    ['itemSwipe', 'Bottom', 'left'],
    ['itemSwipe', 'Bottom', 'right'],
  ]);
  await expect(current(page)).toHaveText('One');
  // Up and down aren't listed: nothing is reported.
  await swipe(page, jump, 0, -38);
  expect(await calls(page, 'itemSwipe')).toHaveLength(2);
  // The lens can still be dragged onto it from another tab.
  await drag(page, '[data-navbar-key="two"]', jump);
  expect(await calls(page, 'action')).toEqual([['action', 'Bottom']]);
});

test('an item can list directions on both axes', async ({ page }) => {
  await mount(page, markup('data-navbar-item-swipe="up down left right"'));
  await swipe(page, jump, 0, -38);
  await swipe(page, jump, -45, 0);
  expect(await calls(page, 'itemSwipe')).toEqual([
    ['itemSwipe', 'Bottom', 'up'],
    ['itemSwipe', 'Bottom', 'left'],
  ]);
});

test('by default a slow swipe still counts', async ({ page }) => {
  await mount(page, markup());
  await timedSwipe(page, 0, 250);
  expect(await calls(page, 'itemSwipe')).toEqual([['itemSwipe', 'Bottom', 'up']]);
});
