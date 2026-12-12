import fs from 'node:fs';
import path from 'node:path';
import { expect, test as base } from '@playwright/test';

export const API = 'http://localhost:4100';
export const PASSWORD = 'Billwise@2026';

/** One demo user for each role. */
export const USERS = { owner: 'vikram', billing: 'neha', purchasing: 'farhan', salesRep: 'rohan' };

export const TOKENS_FILE = path.join(import.meta.dirname, '..', 'test-results', 'tokens.json');

/** @param {string} name */
export const screenshot = (name) => path.join(import.meta.dirname, '..', 'screenshots', `${name}.png`);

/**
 * `signInAs(user)` opens the app as that user without using the form. Every
 * test fails when the page logs an error.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await provide(page);
    expect(errors).toEqual([]);
  },
  signInAs: async ({ page }, provide) => {
    await provide(async (user) => {
      const tokens = JSON.parse(fs.readFileSync(TOKENS_FILE, 'utf8'));
      await page.addInitScript((token) => sessionStorage.setItem('billwise.token', token), tokens[user]);
    });
  },
});

export { expect } from '@playwright/test';
