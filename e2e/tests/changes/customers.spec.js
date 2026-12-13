import { expect, screenshot, test, USERS } from '../support.js';

// Leaves the policy as it found it: the upload-to-invoice flow needs SO-5001 on hold.
test('allowing partial invoices makes SO-5001 billable, and refusing them holds it again', async ({ page, signInAs }) => {
  const money = page.getByRole('region', { name: 'Money on this order' });
  const partial = page.getByRole('checkbox', { name: 'Accepts partial invoices' });
  const days = page.getByLabel('Payment terms (days)');
  const saved = page.getByRole('status', { name: 'The billing policy is saved.' });
  await signInAs(USERS.billing);
  await page.goto('/');
  await expect(page.getByRole('main')).toContainText('₹17,41,806.00');
  await page.goto('/orders/SO-5001');
  await expect(money).toContainText(/Held\s*₹11,40,000\.00/);

  // By keyboard, from the order to its customer.
  await page.getByRole('link', { name: 'Deccan Institute of Science' }).press('Enter');
  await expect(partial).not.toBeChecked();
  await partial.press('Space');
  await days.fill('366');
  await days.press('Enter');
  await expect(page.getByText('Give a whole number of days from 0 to 365.')).toBeVisible();
  await expect(days).toBeFocused();
  await expect(days).toHaveValue('366');
  await expect(partial).toBeChecked();
  await page.screenshot(screenshot('customer-refused'));
  await days.fill('45');
  await days.press('Enter');
  await expect(saved).toBeFocused();
  await page.screenshot(screenshot('customer-saved'));

  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByRole('main')).toContainText('₹28,81,806.00');
  await page.goBack();
  await page.getByRole('link', { name: 'Back to SO-5001' }).click();
  await expect(money).toContainText(/Ready to invoice\s*₹11,40,000\.00/);

  await page.getByRole('link', { name: 'Deccan Institute of Science' }).click();
  await expect(partial).toBeChecked();
  await partial.uncheck();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(saved).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByRole('main')).toContainText('₹17,41,806.00');
  await page.goto('/orders/SO-5001');
  await expect(money).toContainText(/Held\s*₹11,40,000\.00/);
});
