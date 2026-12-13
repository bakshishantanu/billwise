import { expect, test, USERS } from '../support.js';

// The test browser hides scrollbars by itself; here it is up to Billwise. A key
// pressed while something still glides can get lost, so here nothing glides.
test.use({
  launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--disable-smooth-scrolling'] },
  viewport: { width: 1280, height: 600 },
  hasTouch: true,
});

/** @typedef {import('@playwright/test').Page} Page */
/** @typedef {import('@playwright/test').Locator} Locator */

/** What shows a scrollbar: the page or a box that gives up room for one, or one that is drawn. @param {Page} page */
const scrollbars = (page) =>
  page.evaluate(() => {
    const boxes = [...document.querySelectorAll('body *')].filter((element) => {
      const { overflowX, overflowY, borderLeftWidth, borderRightWidth, borderTopWidth, borderBottomWidth } = getComputedStyle(element);
      const bar = Math.max(
        element.offsetWidth - element.clientWidth - Number.parseFloat(borderLeftWidth) - Number.parseFloat(borderRightWidth),
        element.offsetHeight - element.clientHeight - Number.parseFloat(borderTopWidth) - Number.parseFloat(borderBottomWidth),
      );
      return /auto|scroll/.test(overflowX + overflowY) && bar > 1;
    });
    const drawn = [...document.querySelectorAll('.mantine-ScrollArea-scrollbar')].filter((bar) => bar.checkVisibility({ opacityProperty: true }));
    const pageBar = innerWidth - document.documentElement.clientWidth;
    return [...(pageBar > 0 ? ['page'] : []), ...[...boxes, ...drawn].map((element) => element.className)];
  });

/** @param {Page} page */
const pageTop = (page) => page.evaluate(() => scrollY);
/** @param {Locator} box */
const leftOf = (box) => box.evaluate((element) => element.scrollLeft);
/** @param {Locator} box */
const topOf = (box) => box.evaluate((element) => element.scrollTop);

/** What is still to come below and to the right. @param {Locator} box */
const restOf = (box) =>
  box.evaluate((element) => ({
    below: Math.floor(element.scrollHeight - element.clientHeight - element.scrollTop),
    right: Math.floor(element.scrollWidth - element.clientWidth - element.scrollLeft),
  }));

/** Drags a finger over the middle of a box. @param {Page} page @param {Locator} box @param {{ x?: number, y?: number }} by */
async function swipe(page, box, { x = 0, y = 0 }) {
  const { x: left, y: top, width, height } = await box.boundingBox();
  const from = { x: left + width / 2, y: Math.min(top + height / 2, page.viewportSize().height - 50) };
  const client = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', from);
  for (const part of [0.25, 0.5, 0.75, 1]) {
    await touch('touchMove', { x: from.x + x * part, y: from.y + y * part });
  }
  await touch('touchEnd');
}

test('the page shows no scrollbar, and scrolls by wheel, keyboard and touch', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'SO-5002' })).toBeVisible();
  expect(await scrollbars(page)).toEqual([]);

  await page.mouse.move(700, 300);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => pageTop(page)).toBe(200);

  await page.keyboard.press('Home');
  await expect.poll(() => pageTop(page)).toBe(0);
  await page.keyboard.press('End');
  await expect.poll(() => restOf(page.locator('html'))).toMatchObject({ below: 0 });
  await page.keyboard.press('Home');
  await expect.poll(() => pageTop(page)).toBe(0);

  await swipe(page, page.getByRole('main'), { y: -200 });
  await expect.poll(() => pageTop(page)).toBeGreaterThan(100);
});

test('a wide table shows no scrollbar, scrolls sideways, and fades where it goes on', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 700, height: 600 });
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');
  const table = page.getByRole('region', { name: 'Lines table' });
  await table.scrollIntoViewIfNeeded();
  const fades = () => table.evaluate((element) => ['--fade-before', '--fade-after'].map((side) => getComputedStyle(element).getPropertyValue(side) !== '0px'));
  expect(await scrollbars(page)).toEqual([]);
  await expect.poll(fades).toEqual([false, true]);

  await table.hover();
  await page.mouse.wheel(80, 0);
  await expect.poll(() => leftOf(table)).toBe(80);
  await expect.poll(fades).toEqual([true, true]);
  // A mouse with one wheel goes sideways with Shift.
  await page.keyboard.down('Shift');
  await page.mouse.wheel(0, -80);
  await page.keyboard.up('Shift');
  await expect.poll(() => leftOf(table)).toBe(0);

  await table.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => leftOf(table)).toBe(40);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => leftOf(table)).toBe(0);

  await swipe(page, table, { x: -400 });
  await expect.poll(() => restOf(table)).toMatchObject({ right: 0 });
  await expect.poll(fades).toEqual([true, false]);
});

test('a table that fits fades nowhere', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/invoices');
  const table = page.locator('.mantine-TableScrollContainer-scrollContainer');
  await expect(table).toBeVisible();
  expect(await table.evaluate((element) => ['--fade-before', '--fade-after'].map((side) => getComputedStyle(element).getPropertyValue(side)))).toEqual(['0px', '0px']);
});

test('the tabs of a narrow screen show no scrollbar, and bring the chosen one into view', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 500, height: 600 });
  await signInAs(USERS.purchasing);
  await page.goto('/exceptions');
  const tabs = page.getByRole('tablist');
  // With its count, which makes a tab wider.
  const last = page.getByRole('tab', { name: /^Handled\s*\d+$/ });
  await expect(last).toBeVisible();
  expect(await scrollbars(page)).toEqual([]);

  await page.getByRole('tab').first().focus();
  await page.keyboard.press('End');
  await expect(last).toBeInViewport();
  const end = await leftOf(tabs);
  expect(end).toBeGreaterThan(100);
  await swipe(page, tabs, { x: 600 });
  await expect.poll(() => leftOf(tabs)).toBeLessThan(end - 100);
});

test('a long list of a filter shows no scrollbar, and scrolls by wheel and keyboard', async ({ page, signInAs }) => {
  // `hover()` would scroll the page away from a list that still unrolls.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await signInAs(USERS.billing);
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Customer' }).click();
  await expect(page.getByRole('option').first()).toBeInViewport();
  const list = page.getByRole('listbox').locator('[data-scrollarea-viewport]');

  await list.hover();
  await page.mouse.wheel(0, 400);
  await expect.poll(() => restOf(list)).toMatchObject({ below: 0 });
  expect(await topOf(list)).toBeGreaterThan(0);
  expect(await scrollbars(page)).toEqual([]);

  await page.keyboard.press('ArrowDown');
  await expect.poll(() => topOf(list)).toBe(0);
});

test('a window higher than the screen shows no scrollbar, and scrolls', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 1280, height: 360 });
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');
  await page.getByRole('button', { name: 'Create invoice' }).click();
  const invoice = page.getByRole('dialog');
  await expect(invoice.getByRole('table')).toBeVisible();
  expect(await scrollbars(page)).toEqual([]);

  // `click()` may have scrolled the page to the button.
  const behind = await pageTop(page);
  await invoice.hover();
  await page.mouse.wheel(0, 1000);
  await expect.poll(() => restOf(invoice)).toMatchObject({ below: 0 });
  expect(await topOf(invoice)).toBeGreaterThan(0);
  await page.keyboard.press('Home');
  await expect.poll(() => topOf(invoice)).toBe(0);
  expect(await pageTop(page)).toBe(behind);
});
