import { describe, expect, it } from 'vitest';
import { canOpen, menuFor, PAGES, startPath } from './pages.js';

const menuPaths = (role) => menuFor(role).map((page) => page.path);

describe('pages', () => {
  it('shows each role its own menu', () => {
    expect(menuPaths('billing')).toContain('/');
    expect(menuPaths('purchasing')).toContain('/');
    expect(menuPaths('sales_rep')).not.toContain('/');
  });

  it('ends the menu of the owner and billing with the audit log', () => {
    expect(menuPaths('owner').at(-1)).toBe('/audit');
    expect(menuPaths('billing').at(-1)).toBe('/audit');
    expect(menuPaths('purchasing')).not.toContain('/audit');
    expect(menuPaths('sales_rep')).not.toContain('/audit');
  });

  it('starts everyone on the dashboard, except a sales rep', () => {
    expect(startPath('owner')).toBe('/');
    expect(startPath('billing')).toBe('/');
    expect(startPath('purchasing')).toBe('/');
    expect(startPath('sales_rep')).toBe('/my-orders');
  });

  it('starts every role on a page it may open', () => {
    for (const role of ['owner', 'billing', 'purchasing', 'sales_rep']) {
      expect(canOpen(role, startPath(role))).toBe(true);
    }
  });

  it('knows which role may open a path', () => {
    expect(canOpen('sales_rep', '/')).toBe(false);
    expect(canOpen('billing', '/my-orders')).toBe(false);
    expect(canOpen('billing', '/no-such-page')).toBe(false);
  });

  it('has one entry per path', () => {
    expect(new Set(PAGES.map((page) => page.path)).size).toBe(PAGES.length);
  });
});
