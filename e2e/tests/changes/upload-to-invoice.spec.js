import fs from 'node:fs';
import { API, dataFile, expect, screenshot, test, tokenOf, USERS } from '../support.js';

test.describe.configure({ mode: 'serial' });

test('the missing docks arrive, and SO-5001 is invoiced', async ({ page, request, signInAs }) => {
  const headers = { Authorization: `Bearer ${tokenOf(USERS.billing)}` };
  const name = 'vega_2026-12-11.csv';
  const upload = await request.post(`${API}/api/imports`, {
    headers,
    multipart: { files: { name, mimeType: 'text/csv', buffer: fs.readFileSync(dataFile(`demo/${name}`)) } },
  });
  const [{ fileId }] = await upload.json();
  await expect
    .poll(async () => (await (await request.get(`${API}/api/imports/${fileId}`, { headers })).json()).status)
    .toBe('completed');

  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5001');
  const money = page.getByRole('region', { name: 'Money on this order' });
  await expect(money).toContainText('₹11,77,200.00');

  await page.getByRole('button', { name: 'Create invoice' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('does not accept partial invoices, so every line is invoiced in full');
  await expect(dialog.getByRole('textbox')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Create invoice' }).click();

  await expect(dialog).toContainText('Invoice INV-1003 is created');
  await expect(dialog).toContainText('Rupees eleven lakh seventy-seven thousand two hundred only');
  await page.screenshot({ path: screenshot('invoice-created') });
  await dialog.getByRole('button', { name: 'Done' }).click();

  await expect(money).toContainText('This order is fully invoiced.');
  await expect(money).toContainText(/Invoiced so far\s*₹11,77,200\.00/);
  await page.getByRole('button', { name: /CHR-14/ }).click();
  await expect(page.getByRole('region', { name: 'Where line 1 comes from' })).toContainText('INV-1003');

  await page.goto('/');
  await expect(page.getByRole('row', { name: /SO-5001/ })).toContainText('Billed');
});
