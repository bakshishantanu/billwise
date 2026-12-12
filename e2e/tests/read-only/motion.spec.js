import { expect, test, USERS } from '../support.js';

/** @param {import('@playwright/test').Page} page */
const moving = (page) => page.evaluate(() => document.getAnimations().length);

test('what the keyboard opens is there at once', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');

  await page.getByRole('button', { name: /^Line 1/ }).press('Enter');
  await expect(page.getByRole('region', { name: 'Where line 1 comes from' })).toBeVisible();
  expect(await moving(page)).toBe(0);

  await page.getByRole('button', { name: 'Create invoice' }).press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCSS('transition-duration', '0s');
});

test('the invoice window can be closed while it opens', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');
  const open = page.getByRole('button', { name: 'Create invoice' });

  await open.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('opening the demo accounts leaves the form where it is', async ({ page }) => {
  await page.goto('/login');
  const heading = page.getByRole('heading', { name: 'Billwise' });
  const before = await heading.boundingBox();
  await page.getByRole('button', { name: 'Demo accounts' }).click();
  await expect(page.getByText('Neha Kulkarni')).toBeVisible();
  expect(await heading.boundingBox()).toEqual(before);
});
