import { expect, fits, screenshot, test, USERS } from '../support.js';

// Leaves the payment terms as it found them. They change no billing figure.
test('a changed billing policy is in the audit log, with who changed it', async ({ page, signInAs }) => {
  const days = page.getByLabel('Payment terms (days)');
  const saved = page.getByRole('status', { name: 'The billing policy is saved.' });
  await signInAs(USERS.owner);
  // Opened before the change: the log must not stay as it was then.
  await page.goto('/audit');
  await expect(page.getByRole('heading', { name: 'Nothing has been changed yet' })).toBeVisible();

  await page.getByRole('link', { name: 'Customers' }).click();
  await page.getByRole('link', { name: 'Deccan Institute of Science' }).click();
  await expect(days).toHaveValue('45');
  await days.fill('30');
  await days.press('Enter');
  await expect(saved).toBeVisible();
  await page.getByRole('link', { name: 'Audit log' }).click();

  const changed = page.getByRole('row', { name: /45 → 30 days/ });
  await expect(changed).toContainText(/Vikram Rao.*Changed the billing policy of DECCAN: payment terms 45 → 30 days$/);
  await changed.getByRole('link', { name: 'DECCAN' }).press('Enter');
  await expect(page).toHaveURL(/\/customers\/DECCAN$/);
  await days.fill('45');
  await days.press('Enter');
  await expect(saved).toBeVisible();
  await page.getByRole('link', { name: 'Back to audit log' }).click();

  await expect(page.getByRole('row')).toHaveCount(3);
  await expect(page.getByRole('row').nth(1)).toContainText('payment terms 30 → 45 days');
  await page.evaluate(() => document.fonts.ready);
  // The page fades in on the way back.
  await page.waitForFunction(() => !document.getAnimations().some(({ timeline }) => timeline === document.timeline));
  await page.screenshot(screenshot('audit'));
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(await fits(page)).toBe(true);
});
