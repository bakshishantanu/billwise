import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { dashboard, orderItem, orderList } from '../test/orders.js';
import { renderApp } from '../test/renderApp.jsx';

const replies = {
  'GET /api/dashboard': { body: dashboard },
  'GET /api/orders': { body: orderList([orderItem()]) },
  'GET /api/invoices': { body: orderList([]) },
};

describe('moving between pages', () => {
  it('names the page in the tab and takes the keyboard to it', async () => {
    renderApp('/', { as: 'billing', replies });
    await waitFor(() => expect(document.title).toBe('Dashboard – Billwise'));
    await userEvent.click(await screen.findByRole('link', { name: 'Invoices' }));

    await waitFor(() => expect(document.title).toBe('Invoices – Billwise'));
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('leaves no page name in the tab after signing out', async () => {
    renderApp('/', { as: 'billing', replies });
    await waitFor(() => expect(document.title).toBe('Dashboard – Billwise'));
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(document.title).toBe('Billwise'));
  });

  it('offers to skip the menu first', async () => {
    renderApp('/', { as: 'billing', replies });
    await screen.findByRole('link', { name: 'Skip to content' });
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    expect(screen.getByRole('main')).toHaveFocus();
  });
});
