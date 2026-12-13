/** Answers of the dashboard endpoints, small but complete. */

/**
 * @param {Partial<import('../../../server/src/modules/billing/application/views.js').OrderListItem>} [changes]
 * @returns {import('../../../server/src/modules/billing/application/views.js').OrderListItem}
 */
export const orderItem = (changes = {}) => ({
  soNumber: 'SO-5004',
  customerPo: 'PML-2026-077',
  customer: { code: 'PUNEML', name: 'Pune Municipal Labs' },
  rep: { id: 'u3', name: 'Rohan Desai' },
  suppliers: [{ code: 'VEGA', name: 'Vega Scientific' }],
  status: { code: 'READY_TO_BILL', label: 'Ready to bill' },
  holdCodes: ['CANCELLED_BUT_SHIPPED'],
  warnings: [],
  totals: {
    billablePaise: 9_960_000,
    invoicedPaise: 0,
    outstandingPaise: 0,
    heldPaise: 2_260_000,
    heldByReason: { CANCELLED_BUT_SHIPPED: 2_260_000 },
    unvaluedHolds: 0,
  },
  ...changes,
});

/** @param {ReturnType<typeof orderItem>[]} items */
export const orderList = (items) => ({ items, page: 1, pageSize: 20, total: items.length });

/** @type {import('../../../server/src/modules/billing/application/views.js').DashboardView} */
export const dashboard = {
  billablePaise: 9_960_000,
  readyOrders: 1,
  billableByCustomer: [{ customer: { code: 'PUNEML', name: 'Pune Municipal Labs' }, amountPaise: 9_960_000, orders: 1 }],
  heldPaise: 2_260_000,
  unvaluedHolds: 0,
  heldByReason: [{ code: 'CANCELLED_BUT_SHIPPED', amountPaise: 2_260_000, orders: 1 }],
  invoicedThisMonthPaise: 0,
};

export const dashboardReplies = {
  'GET /api/dashboard': { body: dashboard },
  'GET /api/orders': { body: orderList([orderItem()]) },
};
