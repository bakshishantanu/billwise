import { dataFile, expect, screenshot, test, USERS } from '../support.js';

test('a file with a mistake is rejected whole, and names the row', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/imports');
  await page.locator('input[type=file]').setInputFiles(dataFile('demo/invalid/vega_2026-12-12.csv'));

  const card = page.getByRole('listitem', { name: 'vega_2026-12-12.csv' });
  await expect(card).toContainText('Rejected');
  await expect(card).toContainText('Nothing was imported: the file has 1 error.');
  await expect(card).toContainText(/Row 3.*Error in qty.*"two" is not a positive whole number\./);
  await expect(page.getByRole('row', { name: /vega_2026-12-12\.csv/ })).toContainText('Rejected');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ ...screenshot('import-rejected'), fullPage: true });
});

test('a file that was imported before changes nothing', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/imports');
  await page.locator('input[type=file]').setInputFiles(dataFile('seed/aravali_2026-12-04.csv'));
  await expect(page.getByRole('listitem', { name: 'aravali_2026-12-04.csv' })).toContainText(
    'This file was already imported, so nothing changed.',
  );
  await page.goto('/');
  await expect(page.getByRole('row', { name: /SO-5002/ })).toContainText('₹2,43,000.00');
});

test('a file that raises questions names the order lines', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/imports');
  await page.locator('input[type=file]').setInputFiles(dataFile('demo/aravali_2026-12-11.csv'));

  const findings = page.getByRole('listitem', { name: 'aravali_2026-12-11.csv' }).getByRole('listitem');
  await expect(findings).toHaveCount(3);
  await expect(findings.filter({ hasText: 'Unknown purchase order' })).toContainText('Billwise has no PO-7999, line 1 for this supplier');
  await expect(findings.filter({ hasText: 'Unit not recognised' })).toContainText('SO-5005, line 2');
  const overShipped = findings.filter({ hasText: 'More shipped than ordered' });
  await expect(overShipped).toContainText('12 shipped against 10 ordered');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('import-findings'));
  await overShipped.getByRole('link', { name: 'SO-5002' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'SO-5002' })).toBeVisible();
});
