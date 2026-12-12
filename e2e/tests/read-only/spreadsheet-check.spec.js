import { expect, screenshot, test, USERS } from '../support.js';

test('the gap between the old spreadsheet and Billwise is explained to the last paisa', async ({ page, signInAs }) => {
  await signInAs(USERS.owner);
  await page.goto('/');
  await page.getByRole('link', { name: 'Spreadsheet check' }).click();

  const totals = page.getByRole('region', { name: 'Both totals as of 10 Dec 2026' });
  await expect(totals).toContainText('₹16,26,606.00');
  await expect(totals).toContainText('₹17,41,806.00');

  const gap = page.getByRole('region', { name: 'Billwise is ₹1,15,200.00 higher' });
  await expect(gap).toContainText(/Over-billing risk.*−₹2,18,800\.00/);
  await expect(gap).toContainText(/Missed revenue.*\+₹3,34,000\.00/);
  await expect(gap).toContainText(/Unexplained\s*₹0\.00/);

  const orders = page.getByRole('region', { name: '5 orders differ' });
  await expect(orders.getByRole('row', { name: /SO-5002/ })).toContainText('The sheet counted 12 resent units again.');
  await expect(orders.getByRole('row', { name: /SO-5005/ })).toContainText('“50 tips shipped”');
  await expect(orders).toContainText('6 orders agree');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ ...screenshot('spreadsheet-check'), fullPage: true });
});

test('a difference keeps its minus sign on a narrower screen', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAs(USERS.owner);
  await page.goto('/spreadsheet-check');
  const difference = page.getByRole('row', { name: /SO-5002/ }).getByRole('cell').last();
  await expect(difference).toHaveText('−₹1,65,000.00');
  await page.evaluate(() => document.fonts.ready);
  const lines = await difference.evaluate((cell) => {
    const text = document.createRange();
    text.selectNodeContents(cell);
    return new Set([...text.getClientRects()].map((line) => line.top)).size;
  });
  expect(lines).toBe(1);
});
