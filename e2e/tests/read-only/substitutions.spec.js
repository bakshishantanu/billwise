import { expect, screenshot, test, USERS } from '../support.js';

test('the approvals are listed, with who agreed and who wrote it down', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/');
  await page.getByRole('link', { name: 'Substitute approvals' }).click();

  const row = page.getByRole('row', { name: /SO-5003/ });
  await expect(row).toContainText(/line 1.*PH-MTR.*PH-MTR-B.*Prakash Naik.*24 Nov 2026.*Neha.*Approved/);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('substitutions'));
});

test('a wrong part leads to a form that is half filled in already', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/orders/SO-5011');
  await page.getByRole('link', { name: 'Record approval of VG-UPS-1K5' }).click();

  const dialog = page.getByRole('dialog', { name: 'Record an approval' });
  await expect(dialog.getByLabel('Sales order')).toHaveValue('SO-5011');
  await expect(dialog).toContainText('Western Ghats Research');
  await expect(dialog.getByRole('combobox', { name: 'Line' })).toHaveValue(/^1, UPS-1K,/);
  await expect(dialog.getByLabel('Part that came instead')).toHaveValue('VG-UPS-1K5');
  await expect(dialog.getByLabel('Approved by')).toBeFocused();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('substitution-form'));

  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/substitutions$/);
});

test('a sales rep sees the wrong part, but no way to approve it', async ({ page, signInAs }) => {
  await signInAs(USERS.salesRep);
  await page.goto('/orders/SO-5011');
  await expect(page.getByRole('group', { name: 'Held: wrong part shipped' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Record approval/ })).toHaveCount(0);
  await page.goto('/substitutions');
  await expect(page.getByRole('heading', { level: 1, name: 'You can’t open this page' })).toBeVisible();
});
