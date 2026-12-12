import { expect, screenshot, test, USERS } from '../support.js';

test('purchasing sees each exceptions queue with its count from the seed', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/');
  await page.getByRole('link', { name: 'Exceptions' }).click();

  await expect(page.getByRole('heading', { name: 'Exceptions', level: 1 })).toBeVisible();
  const counts = [
    ['Cancelled but shipped', 1],
    ['Unapproved substitutes', 1],
    ['Unmatched shipments', 0],
    ['Over-shipments', 0],
    ['Duplicates', 1],
    ['Outstanding PO lines', 6],
    ['Handled', 0],
  ];
  for (const [label, count] of counts) {
    await expect(page.getByRole('tab', { name: new RegExp(`^${label}\\s*${count}$`) })).toBeVisible();
  }

  const row = page.getByRole('row', { name: /SO-5004/ });
  await expect(row).toContainText('line 2');
  await expect(row).toContainText('Vega Scientific');

  await page.getByRole('tab', { name: /^Unapproved substitutes/ }).click();
  await expect(page.getByRole('row', { name: /SO-5011/ }).getByRole('link', { name: /Record approval/ })).toBeVisible();

  await page.getByRole('tab', { name: /^Cancelled but shipped/ }).click();
  await expect(row).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('exceptions'));
});
