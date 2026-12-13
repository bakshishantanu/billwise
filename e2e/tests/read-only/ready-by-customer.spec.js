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

// `click()` and `hover()` would scroll a page that still rises into place.
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

/** @param {import('@playwright/test').Page} page */
const parts = (page) => {
  const name = 'Ready to invoice, by customer';
  const section = page.getByRole('dialog', { name, exact: true });
  return {
    section,
    button: page.getByRole('button', { name, exact: true }),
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
    const { section, button } = parts(page);
    await expect(section).toBeHidden();
    await button.hover();

    await expect(section.getByRole('listitem')).toHaveText(CUSTOMERS.map(([name, amount]) => `${name} 1 order ${amount}`));
    await expect(section).not.toContainText('Deccan');
    const widths = await section.locator('[data-bar]').evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().width));
    expect(widths).toEqual(widths.toSorted((a, b) => b - a));
    // To the nearest dot, which is 4 px.
    expect(Math.abs(widths.at(-1) - (widths[0] * 99_600) / 540_900)).toBeLessThanOrEqual(4);
    expect(await fits(page)).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot(screenshot(`ready-by-customer-${width}`));
  });
}

test('the panel follows the mouse, and the filters stay on one line', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await signInAs(USERS.billing);
  await page.goto('/');
  const { section, button, customer } = parts(page);
  await expect(page.getByText('11 sales orders', { exact: true })).toBeVisible();
  const supplier = page.getByRole('combobox', { name: 'Supplier' });
  const inLine = async () => {
    const [filter, next] = [await supplier.boundingBox(), await button.boundingBox()];
    expect(next.y).toBeCloseTo(filter.y, 0);
    expect(next.x).toBeGreaterThan(filter.x + filter.width);
  };
  await inLine();

  await button.hover();
  await expect(section).toBeInViewport({ ratio: 1 });
  await customer('Western Ghats').hover();
  await page.waitForTimeout(400);
  await expect(section).toBeVisible();
  const before = await button.boundingBox();
  await customer('Western Ghats').click();
  await expect(page.getByText('2 sales orders', { exact: true })).toBeVisible();
  expect(await button.boundingBox()).toEqual(before);
  await inLine();
  await page.getByRole('link', { name: 'Dashboard' }).hover();
  await expect(section).toBeHidden();
  await expect(page).toHaveURL('/?customer=WGRC');

  // A click keeps it there.
  await button.click();
  await page.getByRole('link', { name: 'Dashboard' }).hover();
  await page.waitForTimeout(400);
  await expect(section).toBeVisible();
  await page.getByText('11,93,800').click();
  await expect(section).toBeHidden();
});

test('a click on a customer shows their orders, and a second click shows all again', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  const { button, customer, orders } = parts(page);
  await expect(orders).toHaveCount(11);
  await button.hover();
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
  await page.screenshot({ ...screenshot('ready-by-customer-chosen') });

  await konkan.click();
  await expect(page).toHaveURL('/');
  await expect(orders).toHaveCount(11);
});

test('the table shows the same figures, and stays through filters, sorting, a reload and all orders', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await signInAs(USERS.billing);
  await page.goto('/');
  const { section, button, customer, orders, view } = parts(page);
  await button.click();
  await section.getByText('Table', { exact: true }).click();

  await expect(page).toHaveURL('/?view=table');
  await expect(section.getByRole('row')).toHaveText(['CustomerOrdersReady to invoice', ...CUSTOMERS.map(([name, amount]) => `${name}1${amount}`)]);
  await expect(orders).toHaveCount(11);
  await customer('Pune').click();
  await expect(orders).toHaveText(['SO-5004']);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Billable' }).click();
  await expect(page).toHaveURL('/?view=table&customer=PUNEML&sort=-billable');
  await page.reload();
  await button.click();
  await expect(view('Table')).toBeChecked();
  await expect(customer('Pune')).toHaveAttribute('aria-pressed', 'true');
  expect(await fits(page)).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ ...screenshot('ready-by-customer-table') });

  await page.getByRole('searchbox').fill('no such order');
  await page.getByRole('button', { name: 'Show all orders' }).click();
  await expect(page).toHaveURL('/?view=table');
  await expect(orders).toHaveCount(11);
});

test('it all works by keyboard', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  const { section, button, customer, orders, view } = parts(page);
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(customer('Bhima')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(view('Chart')).toBeFocused();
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
  await page.keyboard.press('Escape');
  await expect(section).toBeHidden();
  await expect(button).toBeFocused();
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
  const { section, button } = parts(page);
  await button.click();
  await expect(section.getByRole('heading', { name: 'Nothing is ready to invoice' })).toBeVisible();
  await page.screenshot(screenshot('ready-by-customer-nothing'));

  broken = true;
  await page.reload();
  await button.click();
  await expect(section).toContainText('The figures are out.');
  await expect(section.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('the button has one colour under the mouse and while its panel is open', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  const { section, button, customer } = parts(page);
  await button.evaluate((element) => {
    window.colours = [];
    (function look() {
      const { backgroundColor } = getComputedStyle(element);
      if (window.colours.at(-1) !== backgroundColor) {
        window.colours.push(backgroundColor);
      }
      requestAnimationFrame(look);
    })();
  });
  await button.hover();
  await expect(section).toBeVisible();
  await customer('Western Ghats').hover();
  await page.waitForTimeout(400);

  // At rest, then the one colour.
  expect(await page.evaluate(() => window.colours)).toEqual(['rgba(0, 0, 0, 0)', 'rgb(223, 234, 231)']);
});

for (const [width, view] of [
  [1280, 'chart'],
  [1280, 'table'],
  [390, 'chart'],
  [390, 'table'],
]) {
  test(`at ${width} px, a long ${view} scrolls inside the panel, with every customer in it`, async ({ page, signInAs }) => {
    await page.setViewportSize({ width, height: 800 });
    await signInAs(USERS.billing);
    const billableByCustomer = Array.from({ length: 40 }, (_, index) => ({
      customer: { code: `C${index + 1}`, name: `Customer number ${index + 1}` },
      amountPaise: 40_000_000 - index * 900_000,
      orders: 1,
    }));
    await page.route('**/api/dashboard', async (route) => {
      const response = await route.fetch();
      return route.fulfill({ response, json: { ...(await response.json()), billableByCustomer } });
    });
    await page.goto(`/?view=${view}`);
    const { section, button, customer } = parts(page);
    await button.click();
    await expect(customer(/number 1\b/)).toBeInViewport();
    expect((await section.boundingBox()).height).toBeLessThan(500);
    await expect(section.getByRole('button')).toHaveCount(40);
    expect(await fits(page)).toBe(true);
    await page.screenshot(screenshot(`ready-by-customer-long-${view}-${width}`));

    const last = customer(/number 40/);
    await expect(last).not.toBeInViewport();
    await customer(/number 39/).focus();
    await page.keyboard.press('Tab');
    await expect(last).toBeInViewport({ ratio: 0.9 });
    await expect(page.getByRole('radio', { name: 'Chart' })).toBeInViewport();
  });
}
