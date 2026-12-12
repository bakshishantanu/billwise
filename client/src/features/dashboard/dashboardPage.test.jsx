import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { dashboard, dashboardReplies, orderItem, orderList } from '../../test/orders.js';
import { errorAnswer, renderApp } from '../../test/renderApp.jsx';

const requested = (fetchMock) => fetchMock.mock.calls.map(([url]) => url);

describe('dashboard', () => {
  it('shows the figures the API sends', async () => {
    renderApp('/', { as: 'billing', replies: dashboardReplies });

    const figures = await screen.findByRole('region', { name: 'Billing today' });
    expect(await within(figures).findByText('Rupees ninety-nine thousand six hundred only')).toBeInTheDocument();
    expect(figures).toHaveTextContent('₹99,600.00');
    expect(figures).toHaveTextContent('Ready to invoice on 1 sales order');
    expect(figures).toHaveTextContent('Cancelled but shipped');
    expect(figures).not.toHaveTextContent('no known value');
  });

  it('says when some held goods have no known value', async () => {
    renderApp('/', {
      as: 'billing',
      replies: { ...dashboardReplies, 'GET /api/dashboard': { body: { ...dashboard, unvaluedHolds: 2 } } },
    });

    expect(await screen.findByText(/no known value/i)).toBeInTheDocument();
  });

  it('asks the API for what the address says, and puts a sort in the address', async () => {
    const { router, fetchMock } = renderApp('/?status=READY_TO_BILL', { as: 'billing', replies: dashboardReplies });
    await userEvent.click(await screen.findByRole('button', { name: /^held/i }));

    expect(router.state.location.search).toBe('?status=READY_TO_BILL&sort=-held');
    await waitFor(() => expect(requested(fetchMock)).toContain('/api/orders?status=READY_TO_BILL&sort=-held'));
    expect(screen.getByRole('columnheader', { name: /^held/i })).toHaveAttribute('aria-sort', 'descending');
  });

  it('searches while the user types', async () => {
    const { router } = renderApp('/?page=2', { as: 'billing', replies: dashboardReplies });
    await userEvent.type(await screen.findByRole('searchbox', { name: /search/i }), 'pune');

    await waitFor(() => expect(router.state.location.search).toBe('?q=pune'));
  });

  it('offers to clear the filters when nothing matches', async () => {
    const { router } = renderApp('/?status=CANCELLED', {
      as: 'billing',
      replies: { ...dashboardReplies, 'GET /api/orders': { body: orderList([]) } },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Show all orders' }));

    expect(router.state.location.search).toBe('');
  });

  it('leads back from a page after the last one', async () => {
    const { router } = renderApp('/?sort=-held&page=9', {
      as: 'billing',
      replies: { ...dashboardReplies, 'GET /api/orders': { body: { ...orderList([]), page: 9, total: 11 } } },
    });
    expect(await screen.findByText('There is no page 9')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show the first page' }));

    expect(router.state.location.search).toBe('?sort=-held');
  });

  it('shows the error and tries again when asked', async () => {
    let broken = true;
    renderApp('/', {
      as: 'billing',
      replies: {
        ...dashboardReplies,
        'GET /api/orders': () =>
          broken ? errorAnswer(422, 'VALIDATION_FAILED', 'The page is too high.') : { body: orderList([orderItem()]) },
      },
    });
    expect(await screen.findByText('The page is too high.')).toBeInTheDocument();
    broken = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('SO-5004')).toBeInTheDocument();
  });
});
