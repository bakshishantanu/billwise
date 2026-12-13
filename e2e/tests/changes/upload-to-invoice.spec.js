import { dataFile, expect, screenshot, test, USERS } from '../support.js';

test('the missing docks arrive, and SO-5001 is invoiced', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/imports');
  await page.locator('input[type=file]').setInputFiles(dataFile('demo/vega_2026-12-11.csv'));
  const card = page.getByRole('listitem', { name: 'vega_2026-12-11.csv' });
  await expect(card).toContainText(/Imported.*Rows read1Counted1/);
  await expect(card).toContainText('Nothing in this file needs a look.');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('import-done'));

  await page.goto('/orders/SO-5001');
  const money = page.getByRole('region', { name: 'Money on this order' });
  await expect(money).toContainText('₹11,77,200.00');

  await page.getByRole('button', { name: 'Create invoice' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('does not accept partial invoices, so every line is invoiced in full');
  await expect(dialog.getByRole('textbox')).toHaveCount(0);
  const drawnIn = await page.evaluateHandle(() => {
    const seen = [];
    document.addEventListener('transitionrun', ({ propertyName, target }) => target.matches('canvas') && seen.push(propertyName));
    return seen;
  });
  await dialog.getByRole('button', { name: 'Create invoice' }).click();

  await expect(dialog).toContainText('Invoice INV-1003 is created');
  await expect(dialog).toContainText('Rupees eleven lakh seventy-seven thousand two hundred only');
  // Its cheque lines are there at once; drawing them in fought with their drifting.
  await expect(dialog.locator('canvas')).toBeVisible();
  expect(await drawnIn.jsonValue()).toEqual([]);
  await page.screenshot(screenshot('invoice-created'));
  await dialog.getByRole('button', { name: 'Done' }).click();

  await expect(money).toContainText('This order is fully invoiced.');
  await expect(money).toContainText(/Invoiced so far\s*₹11,77,200\.00/);
  await page.getByRole('button', { name: /CHR-14/ }).click();
  await page.getByRole('region', { name: 'Where line 1 comes from' }).getByRole('link', { name: 'INV-1003' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Invoice INV-1003' })).toBeVisible();

  await page.goto('/');
  await expect(page.getByRole('row', { name: /SO-5001/ })).toContainText('Billed');
});
