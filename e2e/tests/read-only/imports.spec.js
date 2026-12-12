import { expect, screenshot, test, USERS } from '../support.js';

test('every supplier file is listed, with what it did', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/');
  await page.getByRole('link', { name: 'Imports' }).click();

  const rows = page.getByRole('row');
  await expect(rows).toHaveCount(6);
  await expect(page.getByRole('row', { name: /aravali_2026-12-04\.csv/ })).toContainText('Imported');
  await page.getByRole('button', { name: 'aravali_2026-12-04.csv' }).click();

  const report = page.getByRole('region', { name: 'Report of aravali_2026-12-04.csv' });
  const resent = report.getByRole('listitem').filter({ hasText: 'Duplicate, ignored' });
  await expect(resent).toContainText('Row 3');
  await expect(resent).toContainText('AD4410287');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: screenshot('imports'), fullPage: true });
});

test('a file that is not a .csv file never leaves the browser', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/imports');
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'shipments.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('x') });
  await expect(page.getByRole('alert')).toHaveText('shipments.xlsx is not a .csv file.');
});
