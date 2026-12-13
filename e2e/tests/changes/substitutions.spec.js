import { expect, screenshot, test, USERS } from '../support.js';

// Leaves the figures of SO-5011 as it found them.
test('an approval makes the goods billable, and revoking it holds them again', async ({ page, signInAs }) => {
  const money = page.getByRole('region', { name: 'Money on this order' });
  const dialog = page.getByRole('dialog');
  await signInAs(USERS.purchasing);
  await page.goto('/orders/SO-5011');
  await expect(money).toContainText(/Held\s*₹31,200\.00/);

  await page.getByRole('link', { name: 'Record approval of VG-UPS-1K5' }).click();
  await dialog.getByLabel('Approved by').fill('Meera Joshi (Western Ghats Research)');
  await dialog.getByLabel('Approved on').fill('2099-01-01');
  await dialog.getByRole('button', { name: 'Record approval' }).click();
  await expect(dialog).toContainText('The approval date is in the future.');
  await expect(dialog.getByLabel('Approved on')).toBeFocused();
  await dialog.getByLabel('Approved on').fill('2026-12-11');
  await dialog.getByLabel('Where to find the approval').fill('Email of 11 December');
  await dialog.getByRole('button', { name: 'Record approval' }).click();

  const outcome = page.getByRole('status').filter({ hasText: 'SO-5011' });
  await expect(outcome).toContainText('UPS-1K5 is approved for SO-5011, line 1.');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('row').nth(1)).toContainText(/SO-5011.*UPS-1K5.*Meera Joshi.*Email of 11 December.*Farhan.*Approved/);
  await page.screenshot(screenshot('substitution-approved'));
  await outcome.getByRole('link', { name: 'Open SO-5011' }).click();
  await expect(money).toContainText(/Ready to invoice\s*₹31,200\.00/);
  await expect(page.getByRole('link', { name: /Record approval/ })).toHaveCount(0);

  await page.getByRole('link', { name: 'Back to substitute approvals' }).click();
  await page.getByRole('button', { name: 'Revoke UPS-1K5 on SO-5011, line 1' }).click();
  await expect(dialog).toContainText('what shipped of it is held');
  await page.screenshot(screenshot('substitution-revoke'));
  await dialog.getByRole('button', { name: 'Revoke approval' }).click();
  await expect(outcome).toContainText('The approval of UPS-1K5 for SO-5011, line 1 is revoked.');
  await expect(page.getByRole('row').nth(1)).toContainText('Revoked');
  await page.goto('/orders/SO-5011');
  await expect(money).toContainText(/Held\s*₹31,200\.00/);
});
