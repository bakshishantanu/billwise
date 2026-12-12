import { expect, screenshot, test, USERS } from '../support.js';

test('the invoices are listed newest first, and each opens', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  await page.getByRole('link', { name: 'Invoices' }).click();

  const rows = page.getByRole('row');
  await expect(rows.nth(1)).toContainText(/INV-1002.*5 Dec 2026.*Indrayani Public School Board.*SO-5007.*₹2,96,703\.00/);
  await expect(rows.nth(2)).toContainText(/INV-1001.*3 Dec 2026.*Konkan Agricultural University.*SO-5010.*₹49,800\.00/);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: screenshot('invoices') });

  await page.getByRole('link', { name: 'INV-1002' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Invoice INV-1002' })).toBeVisible();
  const invoice = page.getByRole('article');
  await expect(invoice).toContainText('IPSB/SCI/2026/14');
  await expect(invoice.getByRole('row', { name: /PIP-200/ })).toContainText(/6 EA.*₹9,450\.50.*₹56,703\.00/);
  await expect(invoice).toContainText('Rupees two lakh ninety-six thousand seven hundred and three only');
  await page.screenshot({ path: screenshot('invoice') });

  await invoice.getByRole('link', { name: 'SO-5007' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'SO-5007' })).toBeVisible();
});

test('a sales rep has no invoice pages', async ({ page, signInAs }) => {
  await signInAs(USERS.salesRep);
  await page.goto('/invoices');
  await expect(page.getByRole('heading', { level: 1, name: 'You can’t open this page' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Invoices' })).toHaveCount(0);
});
