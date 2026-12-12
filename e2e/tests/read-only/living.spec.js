import { expect, test, USERS } from '../support.js';

/** The lines as they are drawn at this moment. @param {import('@playwright/test').Page} page */
const drawing = (page) => page.locator('canvas').evaluate((canvas) => canvas.toDataURL());

/**
 * What a click sets in motion by itself, as `{ name: milliseconds }`: the
 * browser's own fades by what fades, other animations by their name.
 * @param {import('@playwright/test').Locator} target
 */
const fadesAfter = (target) =>
  target.evaluate(async (element) => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    const seen = {};
    const start = performance.now();
    while (performance.now() - start < 900) {
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
      for (const { effect, animationName } of document.getAnimations()) {
        const name = effect.pseudoElement?.match(/^::view-transition-old\((.+)\)$/)?.[1] ?? animationName?.match(/rise/)?.[0];
        if (name) {
          seen[name] = Math.max(seen[name] ?? 0, effect.getTiming().duration);
        }
      }
    }
    return seen;
  });

test('the lines behind the sign-in form never stand still', async ({ page }) => {
  await page.goto('/login');
  for (let look = 0; look < 3; look += 1) {
    const before = await drawing(page);
    await expect.poll(() => drawing(page)).not.toBe(before);
  }
});

test('the lines behind the amount that can be invoiced never stand still either', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  await expect(page.getByText('Ready to invoice on 7 sales orders')).toBeVisible();
  const before = await drawing(page);
  await expect.poll(() => drawing(page)).not.toBe(before);
});

test('the lines are a still picture for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/login');
  const isDrawn = () =>
    page.locator('canvas').evaluate((canvas) => {
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      return data.some((part) => part > 0);
    });
  await expect.poll(isDrawn).toBe(true);
  const before = await drawing(page);
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        setTimeout(resolve, 400);
      }),
  );
  expect(await drawing(page)).toBe(before);
});

test('the lines stay where they are when the demo accounts open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/login');
  const before = await page.locator('canvas').boundingBox();
  await page.getByRole('button', { name: 'Demo accounts' }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(760);
  expect(await page.locator('canvas').boundingBox()).toEqual(before);
});

test('a page fades into the next one, whatever link leads there', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'SO-5001' })).toBeVisible();
  const toInvoices = await fadesAfter(page.getByRole('link', { name: 'Invoices' }));
  expect(toInvoices).toMatchObject({ page: expect.any(Number), rise: expect.any(Number) });
  expect(toInvoices.rise).toBeGreaterThanOrEqual(250);
  await expect(page.getByRole('heading', { name: 'Invoices' })).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  expect(await fadesAfter(page.getByRole('link', { name: 'SO-5001' }))).toEqual(toInvoices);
  await expect(page).toHaveURL(/SO-5001$/);
});

test('a page opens at its top, and Back returns to the same place', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await signInAs(USERS.billing);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'SO-5001' })).toBeVisible();
  const link = page.getByRole('link', { name: 'SO-5009' });
  await page.evaluate(() => scrollTo(0, 300));
  // `click()` would scroll by itself while the page still rises.
  await link.dispatchEvent('click');
  await expect(page.getByRole('heading', { name: 'SO-5009' })).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(link).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(300);
});

test('the menu can be used while a page still fades', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'SO-5001' })).toBeVisible();
  const invoices = await page.getByRole('link', { name: 'Invoices' }).boundingBox();
  const imports = await page.getByRole('link', { name: 'Imports' }).boundingBox();
  await page.mouse.click(imports.x + 20, imports.y + 10);
  await page.waitForFunction(() => document.getAnimations().some(({ effect }) => effect.pseudoElement?.includes('view-transition-old')));
  await page.mouse.click(invoices.x + 20, invoices.y + 10);
  await expect(page).toHaveURL(/invoices$/);
});

/**
 * Clicks, and watches the rows until they are others and fully there.
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} target
 */
const rowsAfter = async (page, target) => {
  const headings = page.getByRole('columnheader');
  const before = await headings.evaluateAll((all) => all.map((heading) => Math.round(heading.getBoundingClientRect().left)));
  const seen = await target.evaluate(async (element) => {
    const rows = document.querySelector('tbody');
    const old = rows.textContent;
    let opacityAtChange;
    element.click();
    const start = performance.now();
    while (performance.now() - start < 3000 && (opacityAtChange === undefined || getComputedStyle(rows).opacity !== '1')) {
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
      if (opacityAtChange === undefined && rows.textContent !== old) {
        opacityAtChange = Number(getComputedStyle(rows).opacity);
      }
    }
    return { opacityAtChange, time: performance.now() - start };
  });
  const after = await headings.evaluateAll((all) => all.map((heading) => Math.round(heading.getBoundingClientRect().left)));
  return { ...seen, headingsMoved: after.some((left, at) => left !== before[at]) };
};

test('rows fade into others under headings that stay where they are', async ({ page, signInAs }) => {
  await signInAs(USERS.billing);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'SO-5001' })).toBeVisible();
  for (const choice of ['On hold', 'Ready to bill']) {
    await page.getByRole('combobox', { name: 'Status' }).click();
    const { opacityAtChange, time, headingsMoved } = await rowsAfter(page, page.getByRole('option', { name: choice }));
    expect(opacityAtChange).toBeLessThan(0.3);
    expect(time).toBeGreaterThan(300);
    expect(headingsMoved).toBe(false);
  }
  const sorted = await rowsAfter(page, page.getByRole('button', { name: 'Billable' }));
  expect(sorted.opacityAtChange).toBeLessThan(0.3);
  expect(sorted.headingsMoved).toBe(false);
});

test('choosing in a list moves neither its words nor the page', async ({ page, signInAs }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await signInAs(USERS.billing);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'SO-5001' })).toBeVisible();
  await page.evaluate(() => scrollTo(0, 200));
  // `click()` would scroll by itself while the page still rises.
  await page.getByRole('combobox', { name: 'Status' }).dispatchEvent('click');
  const lefts = await page.getByRole('option', { name: 'On hold' }).evaluate(async (option) => {
    const words = document.createRange();
    words.selectNodeContents(document.createTreeWalker(option, NodeFilter.SHOW_TEXT).nextNode());
    const seen = new Set([Math.round(words.getBoundingClientRect().left)]);
    option.click();
    while (option.isConnected && option.getBoundingClientRect().width > 0) {
      seen.add(Math.round(words.getBoundingClientRect().left));
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
    }
    return [...seen];
  });
  expect(lefts).toHaveLength(1);
  await expect(page.getByRole('link', { name: 'SO-5002' })).toHaveCount(0);
  expect(await page.evaluate(() => scrollY)).toBe(200);
});

test('the demo accounts close once one is chosen, like every other list', async ({ page }) => {
  await page.goto('/login');
  const button = page.getByRole('button', { name: 'Demo accounts' });
  await button.click();
  await page.getByRole('button', { name: 'Neha Kulkarni' }).click();
  await expect(page.getByLabel('Email')).toHaveValue(/neha/);
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
  await expect(page.getByText('Vikram Rao')).toBeHidden();
});
