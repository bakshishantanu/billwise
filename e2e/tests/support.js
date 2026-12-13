import fs from 'node:fs';
import path from 'node:path';
import { expect, test as base } from '@playwright/test';

export const API = 'http://localhost:4100';
export const PASSWORD = 'Billwise@2026';

/** One demo user for each role. */
export const USERS = { owner: 'vikram', billing: 'neha', purchasing: 'farhan', salesRep: 'rohan' };

export const TOKENS_FILE = path.join(import.meta.dirname, '..', 'test-results', 'tokens.json');

/** Where a picture goes, and that it shows everything at rest. @param {string} name */
export const screenshot = (name) => ({
  path: path.join(import.meta.dirname, '..', 'screenshots', `${name}.png`),
  animations: /** @type {const} */ ('disabled'),
});

/** Whether the page needs no scrolling sideways. @param {import('@playwright/test').Page} page */
export const fits = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

/** @param {string} user */
const tokenOf = (user) => JSON.parse(fs.readFileSync(TOKENS_FILE, 'utf8'))[user];

/** @param {string} name a file in the repository's `data` folder */
export const dataFile = (name) => path.join(import.meta.dirname, '..', '..', 'data', name);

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
      await page.addInitScript((token) => sessionStorage.setItem('billwise.token', token), tokenOf(user));
    });
  },
});

export { expect } from '@playwright/test';
