import { expect, screenshot, test, USERS } from '../support.js';

test('SO-5002 shows the resent shipment it ignored', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  await page.getByRole('link', { name: 'SO-5002' }).click();

  await expect(page.getByRole('region', { name: 'Money on this order' })).toContainText('₹2,43,000.00');
  await page.getByRole('button', { name: /MON-24/ }).click();
  const trace = page.getByRole('region', { name: 'Where line 1 comes from' });
  await expect(trace).toContainText('PO-7003, line 10 to Aravali Distribution');
  const resend = trace.getByRole('row', { name: /ARV-30491/ });
  await expect(resend).toContainText('aravali_2026-12-04.csv, row 3');
  await expect(resend).toContainText('Duplicate, ignored');
  await expect(resend).toContainText('Repeats row 4 of aravali_2026-12-01.csv');
  await expect(trace.getByRole('row', { name: /ARV-30415 BlueDart/ })).toContainText('Counted');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: screenshot('order-trace'), fullPage: true });
});

test('SO-5001 says why it is held, and why there is no invoice to create', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5001');

  const hold = page.getByRole('group', { name: 'Held: waiting for whole order' });
  await expect(hold).toContainText('Deccan Institute of Science does not accept partial invoices.');
  await expect(hold).toContainText('₹11,77,200.00 will become billable as one invoice once line 2 ships.');
  await expect(hold).toContainText('Next to act: Sales rep');

  const button = page.getByRole('button', { name: 'Create invoice' });
  await expect(button).toHaveAttribute('aria-disabled', 'true');
  await button.focus();
  await expect(page.getByRole('tooltip')).toHaveText('What has shipped is held back: waiting for whole order.');
  await page.screenshot({ path: screenshot('order-held') });
});

test('the invoice window adds up what is chosen, and creates nothing by itself', async ({ page, signInAs }) => {
  await signInAs(USERS.owner);
  await page.goto('/orders/SO-5003');
  await page.getByRole('button', { name: 'Create invoice' }).click();

  const dialog = page.getByRole('dialog', { name: 'New invoice for SO-5003' });
  await expect(dialog).toContainText('ordered PH-MTR, shipped approved substitute PH-MTR-B');
  await expect(dialog).toContainText('Rupees one lakh sixty-six thousand six hundred and four only');
  await page.screenshot({ path: screenshot('invoice-window') });
  await dialog.getByRole('textbox', { name: 'Quantity of line 1, PH-MTR' }).fill('2');
  await dialog.getByRole('checkbox', { name: 'Invoice line 2, PIP-200' }).uncheck();
  await expect(dialog).toContainText('Rupees thirty-six thousand four hundred only');

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Create invoice' })).toBeFocused();
});

test('a sales rep sees their own orders, without invoicing, and no one else’s', async ({ page, signInAs }) => {
  await signInAs(USERS.salesRep);
  await page.goto('/my-orders');
  await page.getByRole('link', { name: 'SO-5006' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'SO-5006' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Money on this order' })).toContainText('₹5,40,900.00');
  await expect(page.getByRole('button', { name: 'Create invoice' })).toHaveCount(0);

  await page.goto('/orders/SO-5002');
  await expect(page.getByRole('heading', { name: 'No sales order with this number.' })).toBeVisible();
});
