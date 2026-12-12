import { expect, screenshot, test } from '../support.js';

test('signing in through the form opens the dashboard, and signing out closes it', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Billwise' })).toBeVisible();

  await page.getByRole('button', { name: 'Demo accounts' }).click();
  await expect(page.getByRole('button', { name: /Vikram Rao/ })).toBeVisible();
  await page.screenshot({ path: screenshot('login') });

  await page.getByRole('button', { name: /Neha Kulkarni/ }).click();
  await expect(page.getByLabel('Email')).toHaveValue('neha@meridianlab.example');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByText('₹17,41,806.00')).toBeVisible();
  await expect(page.getByText('Neha Kulkarni')).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
});
