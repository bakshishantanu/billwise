import { expect, fits, screenshot, test, USERS } from '../support.js';

test('the audit log starts empty, at the end of the menu', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  const menu = page.getByRole('navigation').getByRole('link');
  await expect(menu.last()).toHaveText('Audit log');
  await menu.last().click();

  await expect(page).toHaveURL(/\/audit$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Audit log' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Nothing has been changed yet' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('audit-empty'));
});

test('a filter is chosen by keyboard, and says that it finds nothing', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await signInAs(USERS.owner);
  await page.goto('/audit');
  const filter = page.getByRole('combobox', { name: 'Kind of change' });
  await expect(filter).toHaveValue('All changes');

  await filter.press('Enter');
  await expect(page.getByRole('option')).toHaveCount(7);
  await filter.press('ArrowDown');
  await filter.press('Enter');

  await expect(page).toHaveURL(/\/audit\?action=invoice\.created$/);
  await expect(filter).toHaveValue('Invoices created');
  await expect(page.getByRole('heading', { name: 'No changes of this kind yet' })).toBeVisible();
  expect(await fits(page)).toBe(true);

  await page.getByRole('button', { name: 'Show all changes' }).press('Enter');
  await expect(page).toHaveURL(/\/audit$/);
  await expect(filter).toHaveValue('All changes');
});

test('purchasing can’t open the audit log', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/audit');
  await expect(page.getByRole('heading', { level: 1, name: 'You can’t open this page' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Audit log' })).toHaveCount(0);
});
