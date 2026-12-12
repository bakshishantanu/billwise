import { expect, test, USERS } from '../support.js';

/** @param {import('@playwright/test').Page} page */
const moving = (page) => page.evaluate(() => document.getAnimations().length);

/**
 * What a click sets in motion, as `{ property: milliseconds }`.
 * @param {import('@playwright/test').Locator} button
 */
const setInMotion = (button) =>
  button.evaluate(async (element) => {
    // A real click counts one; a key press counts none.
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    const seen = {};
    for (let frame = 0; frame < 6; frame += 1) {
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
      // Loading bars go on fading by themselves; only transitions answer a click.
      for (const movement of document.getAnimations().filter(({ transitionProperty }) => transitionProperty)) {
        seen[movement.transitionProperty] = movement.effect.getTiming().duration;
      }
    }
    return seen;
  });

/** Shorter than this, a movement is over before anybody sees it. */
const VISIBLE = 300;

test('a line slides open and shut, long enough to be seen', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');
  const line = page.getByRole('button', { name: /^Line 1/ });
  const trace = page.getByRole('region', { name: 'Where line 1 comes from' });

  expect((await setInMotion(line))['grid-template-rows']).toBeGreaterThanOrEqual(VISIBLE);
  await expect(trace).toBeVisible();
  expect((await setInMotion(line))['grid-template-rows']).toBeGreaterThanOrEqual(VISIBLE);
  await expect(trace).toBeHidden();
});

test('the invoice window rises into place, long enough to be seen', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');
  const movements = await setInMotion(page.getByRole('button', { name: 'Create invoice' }));
  expect(movements.transform).toBeGreaterThanOrEqual(VISIBLE);
});

test('the cheque lines are printed when the amount arrives, and not again on the way back', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  await page.waitForFunction(() => document.getAnimations().some(({ transitionProperty }) => transitionProperty === 'clip-path'));
  await expect.poll(() => moving(page)).toBe(0);

  await page.getByRole('link', { name: 'Invoices' }).click();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByText('Ready to invoice on 7 sales orders')).toBeVisible();
  expect(await moving(page)).toBe(0);
});

test('nothing moves for people who ask for less motion', async ({ page, signInAs }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');
  expect(await setInMotion(page.getByRole('button', { name: /^Line 1/ }))).toEqual({});
  await expect(page.getByRole('region', { name: 'Where line 1 comes from' })).toBeVisible();
  expect(await setInMotion(page.getByRole('button', { name: 'Create invoice' }))).toEqual({});
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('what the keyboard opens is there at once', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');

  await page.getByRole('button', { name: /^Line 1/ }).press('Enter');
  await expect(page.getByRole('region', { name: 'Where line 1 comes from' })).toBeVisible();
  expect(await moving(page)).toBe(0);

  await page.getByRole('button', { name: 'Create invoice' }).press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCSS('transition-duration', '0s');
});

test('the invoice window can be closed while it opens', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/orders/SO-5002');
  const open = page.getByRole('button', { name: 'Create invoice' });

  await open.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('opening the demo accounts leaves the form where it is', async ({ page }) => {
  await page.goto('/login');
  const heading = page.getByRole('heading', { name: 'Billwise' });
  const before = await heading.boundingBox();
  await page.getByRole('button', { name: 'Demo accounts' }).click();
  await expect(page.getByText('Neha Kulkarni')).toBeVisible();
  expect(await heading.boundingBox()).toEqual(before);
});
