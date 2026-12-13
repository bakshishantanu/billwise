import { expect, screenshot, test, USERS } from '../support.js';

// Marks SO-5004 line 2 handled for good: an acknowledgement is never removed.
// It changes no billing figure.
test('an exception marked handled, with its note, moves to the Handled tab', async ({ page, signInAs }) => {
  const dialog = page.getByRole('dialog', { name: 'Mark as handled' });
  await signInAs(USERS.purchasing);
  await page.goto('/exceptions');
  await expect(page.getByRole('tab', { name: /^Cancelled but shipped\s*1$/ })).toBeVisible();

  await page.getByRole('button', { name: 'Mark SO-5004, line 2 handled' }).click();
  await expect(dialog).toContainText('SO-5004, line 2');
  await dialog.getByRole('button', { name: 'Mark handled' }).click();
  await expect(dialog).toContainText('Say what was done.');
  await dialog.getByLabel(/What was done/).fill('Vega collects the two printers on Monday.');
  await dialog.getByRole('button', { name: 'Mark handled' }).click();

  await expect(page.getByRole('status').filter({ hasText: 'SO-5004' })).toContainText('SO-5004, line 2 is marked handled.');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('tab', { name: /^Cancelled but shipped\s*0$/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Nothing shipped against a cancelled line' })).toBeVisible();

  await page.getByRole('tab', { name: /^Handled\s*1$/ }).click();
  await expect(page.getByRole('row', { name: /Vega collects/ })).toContainText(
    /Cancelled but shipped.*SO-5004, line 2.*Vega collects the two printers on Monday\..*Farhan/,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('exception-handled'));
});
