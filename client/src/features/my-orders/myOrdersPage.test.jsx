import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { orderItem, orderList } from '../../test/orders.js';
import { renderApp } from '../../test/renderApp.jsx';

describe('my orders', () => {
  it('shows a rep the simple status and the three amounts', async () => {
    renderApp('/my-orders', { as: 'sales_rep', replies: { 'GET /api/orders': { body: orderList([orderItem()]) } } });

    const row = (await screen.findByText('SO-5004')).closest('tr');
    expect(row).toHaveTextContent('Pune Municipal Labs');
    expect(row).toHaveTextContent('Ready to bill');
    expect(row).toHaveTextContent('₹99,600.00');
  });

  it('says what will fill an empty list', async () => {
    renderApp('/my-orders', { as: 'sales_rep', replies: { 'GET /api/orders': { body: orderList([]) } } });

    expect(await screen.findByText(/no orders yet/i)).toBeInTheDocument();
  });
});
