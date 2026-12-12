import { expect, test, USERS } from '../support.js';

// The test browser hides scrollbars; people on Windows have them, 15 px wide.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] }, viewport: { width: 1280, height: 720 } });

/** The room the page has beside its scrollbar. @param {import('@playwright/test').Page} page */
const room = (page) => page.evaluate(() => document.body.getBoundingClientRect().width);

/** @param {import('@playwright/test').Page} page */
const scrolls = (page) => page.evaluate(() => document.documentElement.scrollHeight > document.documentElement.clientHeight);

test('a line that makes the page scroll pushes nothing sideways', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');
  const line = page.getByRole('button', { name: /^Line 1/ });
  await expect(line).toBeVisible();
  expect(await scrolls(page)).toBe(false);
  const before = await room(page);

  await line.click();
  await expect.poll(() => scrolls(page)).toBe(true);
  expect(await room(page)).toBe(before);

  await page.getByRole('button', { name: 'Create invoice' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await room(page)).toBe(before);
});

test('the demo accounts push the sign-in form nowhere', async ({ page }) => {
  await page.goto('/login');
  const heading = page.getByRole('heading', { name: 'Billwise' });
  const before = await heading.boundingBox();
  await page.getByRole('button', { name: 'Demo accounts' }).click();
  await expect.poll(() => scrolls(page)).toBe(true);
  expect(await heading.boundingBox()).toEqual(before);
});
