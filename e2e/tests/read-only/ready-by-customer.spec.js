import { expect, fits, screenshot, test, USERS } from '../support.js';

/** With the demo data, largest first. They add up to ₹17,41,806.00. */
const CUSTOMERS = [
  ['Bhima Water Testing Authority', '₹5,40,900.00'],
  ['Indrayani Public School Board', '₹2,77,802.00'],
  ['Western Ghats Research Centre', '₹2,70,000.00'],
  ['Sahyadri General Hospital', '₹2,43,000.00'],
  ['Konkan Agricultural University', '₹1,66,604.00'],
  ['City Central Library', '₹1,43,900.00'],
  ['Pune Municipal Labs', '₹99,600.00'],
];

/** @param {import('@playwright/test').Page} page */
const parts = (page) => {
  const section = page.getByRole('region', { name: 'Ready to invoice, by customer', exact: true });
  return {
    section,
    customer: (name) => section.getByRole('button', { name }),
    view: (name) => section.getByRole('radio', { name }),
    orders: page.getByRole('region', { name: 'Sales orders', exact: true }).getByText(/^SO-\d+$/),
  };
};

for (const width of [390, 1280, 1440]) {
  test(`at ${width} px, the bars show whom to invoice first`, async ({ page, signInAs }) => {
    await page.setViewportSize({ width, height: 900 });
    await signInAs(USERS.billing);
    await page.goto('/');
    const { section } = parts(page);

    await expect(section.getByRole('listitem')).toHaveText(CUSTOMERS.map(([name, amount]) => `${name} 1 order ${amount}`));
    await expect(section).not.toContainText('Deccan');
    const widths = await section.locator('[data-bar]').evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().width));
    expect(widths).toEqual(widths.toSorted((a, b) => b - a));
    expect(widths.at(-1) / widths[0]).toBeCloseTo(99_600 / 540_900, 2);
    expect(await fits(page)).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ ...screenshot(`ready-by-customer-${width}`), fullPage: true });
  });
}

test('a click on a customer shows their orders, and a second click shows all again', async ({ page, signInAs }) => {
  // `click()` would scroll a page that still rises into place.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await signInAs(USERS.billing);
  await page.goto('/');
  const { customer, orders } = parts(page);
  await expect(orders).toHaveCount(11);
  const konkan = customer('Konkan');
  const before = await konkan.boundingBox();

  await konkan.click();
  await expect(page).toHaveURL('/?customer=KONKAN');
  // All of them: SO-5010 has nothing to invoice now, so the bar counts one order.
  await expect(orders).toHaveText(['SO-5003', 'SO-5010']);
  await expect(konkan).toHaveAttribute('aria-pressed', 'true');
  await expect(konkan.locator('svg')).toBeVisible();
  await expect(customer('Bhima').locator('svg')).toBeHidden();
  await expect(page.getByRole('combobox', { name: 'Customer' })).toHaveValue('Konkan Agricultural University');
  expect(await konkan.boundingBox()).toEqual(before);
  await page.screenshot({ ...screenshot('ready-by-customer-chosen'), fullPage: true });

  await konkan.click();
  await expect(page).toHaveURL('/');
  await expect(orders).toHaveCount(11);
});

test('the table shows the same figures, and stays through filters, sorting, a reload and all orders', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await signInAs(USERS.billing);
  await page.goto('/');
  const { section, customer, orders, view } = parts(page);
  await section.getByText('Table', { exact: true }).click();

  await expect(page).toHaveURL('/?view=table');
  await expect(section.getByRole('row')).toHaveText(['CustomerOrdersReady to invoice', ...CUSTOMERS.map(([name, amount]) => `${name}1${amount}`)]);
  await expect(orders).toHaveCount(11);
  await customer('Pune').click();
  await expect(orders).toHaveText(['SO-5004']);
  await page.getByRole('button', { name: 'Billable' }).click();
  await expect(page).toHaveURL('/?view=table&customer=PUNEML&sort=-billable');
  await page.reload();
  await expect(view('Table')).toBeChecked();
  await expect(customer('Pune')).toHaveAttribute('aria-pressed', 'true');
  expect(await fits(page)).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ ...screenshot('ready-by-customer-table'), fullPage: true });

  await page.getByRole('searchbox').fill('no such order');
  await page.getByRole('button', { name: 'Show all orders' }).click();
  await expect(page).toHaveURL('/?view=table');
  await expect(orders).toHaveCount(11);
});

test('it all works by keyboard', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  const { customer, orders, view } = parts(page);
  await expect(customer('Bhima')).toBeVisible();

  await view('Chart').focus();
  await page.keyboard.press('Tab');
  await expect(customer('Bhima')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/?customer=INDRAYANI');
  await expect(orders).toHaveCount(1);
  await expect(customer('Indrayani')).toBeFocused();
  await page.screenshot(screenshot('ready-by-customer-keyboard'));
  await page.keyboard.press('Space');
  await expect(page).toHaveURL('/');

  await view('Chart').focus();
  await page.keyboard.press('ArrowRight');
  await expect(view('Table')).toBeChecked();
  await expect(page).toHaveURL('/?view=table');
  await page.keyboard.press('Tab');
  await expect(customer('Bhima')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/?view=table&customer=BHIMA');
});

test('says so when nothing is ready, and when the figures don’t come', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  let broken = false;
  await page.route('**/api/dashboard', async (route) => {
    if (broken) {
      return route.fulfill({ status: 422, json: { error: { code: 'BROKEN', message: 'The figures are out.', details: [] } } });
    }
    const response = await route.fetch();
    return route.fulfill({ response, json: { ...(await response.json()), billableByCustomer: [] } });
  });
  await page.goto('/');
  const { section } = parts(page);
  await expect(section.getByRole('heading', { name: 'Nothing is ready to invoice' })).toBeVisible();
  await page.screenshot(screenshot('ready-by-customer-nothing'));

  broken = true;
  await page.reload();
  await expect(section).toContainText('The figures are out.');
  await expect(section.getByRole('button', { name: 'Try again' })).toBeVisible();
});
