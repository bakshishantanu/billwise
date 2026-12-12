import path from 'node:path';
import { expect, test } from '@playwright/test';

const screenshot = (name) => path.join(import.meta.dirname, '..', 'screenshots', `${name}.png`);

test('opening the app lands on the login page', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Billwise' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

  await page.screenshot({ path: screenshot('login'), fullPage: true });
});
