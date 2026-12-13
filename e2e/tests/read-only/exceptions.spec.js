import { expect, screenshot, test, USERS } from '../support.js';

test('purchasing sees each exceptions queue with its count from the seed', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.goto('/');
  await page.getByRole('link', { name: 'Exceptions' }).click();

  await expect(page.getByRole('heading', { name: 'Exceptions', level: 1 })).toBeVisible();
  const counts = [
    ['Cancelled but shipped', 1],
    ['Unapproved substitutes', 1],
    ['Unmatched shipments', 0],
    ['Over-shipments', 0],
    ['Duplicates', 1],
    ['Outstanding PO lines', 5],
    ['Handled', 0],
  ];
  for (const [label, count] of counts) {
    await expect(page.getByRole('tab', { name: new RegExp(`^${label}\\s*${count}$`) })).toBeVisible();
  }

  const row = page.getByRole('row', { name: /SO-5004/ });
  await expect(row).toContainText('line 2');
  await expect(row).toContainText('Vega Scientific');

  await page.getByRole('tab', { name: /^Unapproved substitutes/ }).click();
  await expect(page.getByRole('row', { name: /SO-5011/ }).getByRole('link', { name: /Record approval/ })).toBeVisible();

  await page.getByRole('tab', { name: /^Cancelled but shipped/ }).click();
  await expect(row).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot(screenshot('exceptions'));
});

test('all seven tabs share one row on a 1440 px screen', async ({ page, signInAs }) => {
  await signInAs(USERS.purchasing);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/exceptions');
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveCount(7);
  await expect(page.getByRole('tab', { name: /^Handled\s*\d+$/ })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const tops = await tabs.evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().top)));

  expect(new Set(tops).size).toBe(1);
  // Nothing hidden off to the side either.
  const list = await page.getByRole('tablist').evaluate((element) => ({ scroll: element.scrollWidth, client: element.clientWidth }));
  expect(list.scroll).toBeLessThanOrEqual(list.client);
});
