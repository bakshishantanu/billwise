import { expect, screenshot, test, USERS } from '../support.js';

/** @param {import('@playwright/test').Page} page */
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('the list says how each customer wants to be billed', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  await page.getByRole('link', { name: 'Customers' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Customers' })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(9);
  await expect(page.getByRole('row', { name: /Deccan/ })).toContainText(/Meera Joshi.*Not accepted.*45 days/);
  await expect(page.getByRole('row', { name: /Pune Municipal/ })).toContainText(/Swati Patil.*Accepted.*60 days/);
  await expect(page.getByRole('row', { name: /City Central/ })).toContainText(/None on file.*Accepted.*30 days/);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('customers'));
});

test('a customer has its contact, its notes and its billing policy', async ({ page, signInAs }) => {
  await signInAs(USERS.owner);
  await page.goto('/customers');
  await page.getByRole('link', { name: 'Deccan Institute of Science' }).click();

  await expect(page).toHaveURL(/\/customers\/DECCAN$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Deccan Institute of Science' })).toBeVisible();
  const main = page.getByRole('main');
  await expect(main).toContainText('accounts@deccanscience.example');
  await expect(main).toContainText('AP rejects partial invoices.');
  await expect(page.getByRole('checkbox', { name: 'Accepts partial invoices' })).not.toBeChecked();
  await expect(main).toContainText('nothing on an order can be invoiced until every active line has shipped');
  await expect(page.getByLabel('Payment terms (days)')).toHaveValue('45');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('customer'));
  await page.getByRole('link', { name: 'Back to customers' }).click();
  await expect(page).toHaveURL(/\/customers$/);
});

test('both pages fit on a smaller desktop', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await signInAs(USERS.billing);
  await page.goto('/customers');
  await expect(page.getByRole('row', { name: /Deccan/ })).toBeVisible();
  expect(await fits(page)).toBe(true);
  await page.goto('/customers/DECCAN');
  await expect(page.getByRole('button', { name: 'Save' })).toBeInViewport();
  expect(await fits(page)).toBe(true);
});

test('an order leads to its customer, but not for purchasing', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/orders/SO-5001');
  await expect(page.getByRole('main')).toContainText('Deccan Institute of Science');
  await expect(page.getByRole('link', { name: 'Deccan Institute of Science' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Customers' })).toHaveCount(0);
  await page.goto('/customers/DECCAN');
  await expect(page.getByRole('heading', { level: 1, name: 'You can’t open this page' })).toBeVisible();
});
