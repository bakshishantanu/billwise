import { expect, screenshot, test, USERS } from '../support.js';

/** @param {import('@playwright/test').Page} page @param {string} name */
const back = (page, name) => page.getByRole('link', { name: `Back to ${name}` });

test('back from a customer to its order, and to the list as it was filtered', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/?status=ON_HOLD');
  await page.getByRole('link', { name: 'SO-5001' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'SO-5001' })).toBeVisible();
  await expect(back(page, 'dashboard')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('back-from-order'));
  await page.getByRole('link', { name: 'Deccan Institute of Science' }).click();
  await expect(back(page, 'SO-5001')).toBeVisible();

  // The way back is part of the visit, so a reload keeps all of it.
  await page.reload();
  await back(page, 'SO-5001').press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'SO-5001' })).toBeVisible();
  await back(page, 'dashboard').click();
  await expect(page).toHaveURL(/\/\?status=ON_HOLD$/);
  await expect(page.getByRole('combobox', { name: 'Status' })).toHaveValue('On hold');
  await expect(page.getByRole('link', { name: /^Back to/ })).toHaveCount(0);
});

test('back from an invoice to the invoices, and from its order to the invoice', async ({ page, signInAs }) => {
  await signInAs(USERS.owner);
  await page.goto('/invoices');
  await page.getByRole('link', { name: 'INV-1002' }).click();
  await expect(back(page, 'invoices')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('back-from-invoice'));
  await page.getByRole('link', { name: 'SO-5007' }).click();
  await back(page, 'INV-1002').click();
  await back(page, 'invoices').click();
  await expect(page).toHaveURL(/\/invoices$/);
});

test('back from the approval form to the exceptions tab it was opened from', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/exceptions');
  await page.getByRole('tab', { name: /^Unapproved substitutes/ }).click();
  await page.getByRole('link', { name: 'Record approval of VG-UPS-1K5' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.screenshot(screenshot('back-from-approvals'));
  await back(page, 'exceptions').click();
  await expect(page.getByRole('tab', { name: /^Unapproved substitutes/ })).toHaveAttribute('aria-selected', 'true');
});

test('a sales rep who opens an order by its address goes back to their own orders', async ({ page, signInAs }) => {
  await signInAs(USERS.salesRep);
  await page.goto('/orders/SO-5001');
  await back(page, 'my orders').click();
  await expect(page).toHaveURL(/\/my-orders$/);
});
