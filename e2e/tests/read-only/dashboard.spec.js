import { expect, screenshot, test, USERS } from '../support.js';

const orderNumbers = (page) => page.getByRole('table').getByText(/^SO-\d+$/);

test('the dashboard shows what can be invoiced and what is held', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');

  const figures = page.getByRole('region', { name: 'Billing today' });
  await expect(figures).toContainText('Ready to invoice on 7 sales orders');
  await expect(figures).toContainText('₹17,41,806.00');
  await expect(figures).toContainText('Rupees seventeen lakh forty-one thousand eight hundred and six only');
  await expect(figures).toContainText(/Held\s*₹11,93,800\.00/);
  await expect(figures).toContainText(/Waiting for whole order 1 order\s*₹11,40,000\.00/);
  await expect(figures).toContainText(/Wrong part shipped 1 order\s*₹31,200\.00/);
  await expect(figures).toContainText(/Cancelled but shipped 1 order\s*₹22,600\.00/);
  await expect(figures).toContainText(/Invoiced this month\s*₹3,46,503\.00/);

  await expect(orderNumbers(page)).toHaveCount(11);
  await expect(page.getByRole('row', { name: /SO-5008/ })).toContainText('No billing contact');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: screenshot('dashboard') });
});

test('filters, search and sort live in the address', async ({ page, signInAs }) => {
  await signInAs(USERS.owner);
  await page.goto('/');

  await page.getByRole('combobox', { name: 'Status' }).click();
  await page.getByRole('option', { name: 'Ready to bill' }).click();
  await expect(page.getByText('7 sales orders', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Billable' }).click();
  await expect(page).toHaveURL('/?status=READY_TO_BILL&sort=-billable');
  await expect(orderNumbers(page).first()).toHaveText('SO-5006');

  await page.getByRole('searchbox').fill('konkan');
  await expect(orderNumbers(page)).toHaveText(['SO-5003']);
  await page.reload();
  await expect(orderNumbers(page)).toHaveText(['SO-5003']);
  await expect(page.getByRole('searchbox')).toHaveValue('konkan');

  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(orderNumbers(page)).toHaveCount(11);

  await page.getByRole('searchbox').fill('no such order');
  await expect(page.getByRole('heading', { name: 'No sales order matches' })).toBeVisible();
  await page.screenshot({ path: screenshot('dashboard-nothing-found') });
});

test('a sales rep starts on their own orders and has no dashboard', async ({ page, signInAs }) => {
  await signInAs(USERS.salesRep);
  await page.goto('/');

  await expect(page).toHaveURL('/my-orders');
  await expect(orderNumbers(page)).toHaveText(['SO-5001', 'SO-5004', 'SO-5006', 'SO-5011']);
  await expect(page.getByRole('row', { name: /SO-5001/ })).toContainText('On hold (waiting for the whole order)');
  await expect(page.getByRole('navigation', { name: 'Main menu' })).not.toContainText('Dashboard');
  await page.screenshot({ path: screenshot('my-orders') });
});
