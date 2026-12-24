import { expect, type Locator, type Page, test } from '@playwright/test';

/**
 * The colour `y` px below the top edge of `target`, at the share `x` of its width. From a screenshot of the whole
 * viewport: one cropped to the glass leaves out the surroundings it reflects.
 */
async function pixel(page: Page, target: Locator, x: number, y: number): Promise<{ r: number; g: number; b: number }> {
  const box = (await target.boundingBox())!;
  // One image pixel per CSS pixel, also where the project emulates a denser screen.
  const shot = await page.screenshot({ scale: 'css' });
  // Kept with the report, to see what went wrong in a browser that isn't at hand.
  await test.info().attach('viewport', { body: shot, contentType: 'image/png' });
  const image = shot.toString('base64');
  return page.evaluate(
    async ({ image, x, y }) => {
      const source = new Image();
      source.src = `data:image/png;base64,${image}`;
      await source.decode();
      const canvas = document.createElement('canvas');
      canvas.width = source.naturalWidth;
      canvas.height = source.naturalHeight;
      const context = canvas.getContext('2d')!;
      context.drawImage(source, 0, 0);
      const [r, g, b] = context.getImageData(x, y, 1, 1).data;
      return { r: r!, g: g!, b: b! };
    },
    { image, x: Math.round(box.x + x * box.width), y: Math.round(box.y + y) },
  );
}

async function open(page: Page): Promise<void> {
  await page.goto('/tests/reflection.html');
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
  await page.waitForTimeout(500);
}

const bar = (page: Page, name: string) => page.locator(`nav[aria-label="${name}"] > [data-navbar-section]`).first();

test('the top edge picks up the colour of what is above the glass', async ({ page }) => {
  await open(page);
  // Between the first two items, just inside the rim: blue under the sky, warm under the fire.
  // Sampled light arrives a moment after mounting and eases in, later still on a busy machine.
  const warmth = async (name: string, x: number) => {
    const { r, b } = await pixel(page, bar(page, name), x, 4);
    return r - b;
  };
  await expect.poll(() => warmth('Dark, sky', 0.68), { timeout: 10_000 }).toBeLessThan(-12);
  await expect.poll(() => warmth('Dark, fire', 0.33), { timeout: 10_000 }).toBeGreaterThan(8);
});

test('without its surroundings the rim stays neutral, and --lg-nav-reflection: 0 turns the light off', async ({
  page,
}) => {
  await open(page);
  const glass = bar(page, 'Dark, sky');
  const blue = async () => {
    const { r, b } = await pixel(page, glass, 0.68, 4);
    return b - r;
  };
  await expect.poll(blue, { timeout: 10_000 }).toBeGreaterThan(12);
  const lit = await blue();
  await page.addStyleTag({ content: 'nav { --lg-nav-reflection: 0 }' });
  expect(lit).toBeGreaterThan((await blue()) + 8);
});

test('Reduce Transparency leaves the reflection out', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium emulates prefers-reduced-transparency.');
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });
  await open(page);
  const display = await page
    .locator('.lg-navbar__rim')
    .first()
    .evaluate((rim) => getComputedStyle(rim, '::after').display);
  expect(display).toBe('none');
});

test('setGlass changes the material and goes back to the defaults', async ({ page, browserName }) => {
  await open(page);
  const nav = page.locator('nav').first();
  const glass = bar(page, 'Dark, sky');
  const look = () =>
    glass.evaluate((element) => ({
      filter: getComputedStyle(element, '::before').backdropFilter,
      tint: getComputedStyle(element, '::after').backgroundColor,
    }));
  const set = (options?: object) =>
    page.evaluate(
      (options) => (window as unknown as { bars: { setGlass(o?: object): void }[] }).bars[0]!.setGlass(options),
      options,
    );
  const regular = await look();
  await set({ style: 'tinted', blur: 8, reflection: 0.5, gloss: 0, lightAngle: -35 });
  await expect(nav).toHaveClass(/lg-navbar--glass-tinted/);
  // The tint fades between styles.
  const tint = async () => (await look()).tint;
  await expect.poll(tint).not.toBe(regular.tint);
  if (browserName === 'chromium') expect((await look()).filter).toContain('blur(8px)');
  await set({ style: 'clear' });
  await expect.poll(tint).not.toBe(regular.tint);
  await set();
  await expect.poll(look).toEqual(regular);
  expect(await nav.getAttribute('style')).toBeFalsy();
  await expect(set({ bend: 5 })).rejects.toThrow(/bend must be between/);
});

test('labels and icons are drawn without outlines, except on see-through glass', async ({ page }) => {
  await open(page);
  const effects = () =>
    page
      .locator('nav')
      .first()
      .evaluate((nav) => [
        getComputedStyle(nav.querySelector('[data-navbar-label]')!).textShadow,
        getComputedStyle(nav.querySelector('[data-navbar-icon]')!).filter,
      ]);
  expect(await effects()).toEqual(['none', 'none']);
  await page.evaluate(() =>
    (window as unknown as { bars: { setTransparency(value: number): void }[] }).bars[0]!.setTransparency(90),
  );
  expect((await effects())[0]).not.toBe('none');
});

test('where the surroundings cannot be mirrored, their colours are sampled into the rim', async ({ page }) => {
  // Bend a copy in every engine, as Safari and Firefox do.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgentData', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'userAgent', { value: 'Copy mode', configurable: true });
  });
  await open(page);
  const lights = (name: string) =>
    bar(page, name)
      .locator(':scope > .lg-navbar__rim')
      .evaluate((rim) => Array.from({ length: 10 }, (_, i) => rim.style.getPropertyValue(`--_lg-light-${i}`)));
  await expect.poll(async () => (await lights('Dark, sky'))[2]).toMatch(/^rgb\(/);
  const found = await lights('Dark, sky');
  const [r, , b] = /rgb\((\d+) (\d+) (\d+)/.exec(found[2]!)!.slice(1).map(Number);
  expect(b!).toBeGreaterThan(r!);
  // The blur is on the pill itself, never on a layer that could take in its icons.
  const blurs = await bar(page, 'Dark, sky').evaluate((pill) => [
    getComputedStyle(pill).backdropFilter,
    getComputedStyle(pill, '::before').backdropFilter,
    getComputedStyle(pill.querySelector('.lg-navbar__rim')!, '::after').backdropFilter,
  ]);
  expect(blurs[0]).toContain('blur(');
  expect(blurs.slice(1)).toEqual(['none', 'none']);
  // Nothing but the black page lies below, and black gives no light.
  expect(found.slice(5).every((light) => light === 'transparent' || light.endsWith('/ 0.00)'))).toBe(true);
});

test('the reflection keeps the shape of the glass inside a rounded container', async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: '.scene { border-radius: 40px }' });
  const round = page.locator('nav[aria-label="Dark, fire"] > [data-navbar-section]').last();
  const box = (await round.boundingBox())!;
  // The corner of the round button's box lies outside its glass: only the page and the soft shadow show there.
  const corner = await pixel(page, round, 2 / box.width, 2);
  expect(Math.max(corner.r, corner.g, corner.b)).toBeLessThan(12);
});
