import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { apiFetch } from './api.js';

/**
 * Everything the client reads from the API, in one place. What an invoice or an
 * import can change is kept under one key, so it is refreshed in one go.
 */

const BILLING = ['billing'];

/** Fetches every billing figure again, at once for what is on screen. @param {import('@tanstack/react-query').QueryClient} queryClient */
export const refreshBilling = (queryClient) => queryClient.invalidateQueries({ queryKey: BILLING });

/**
 * @typedef {import('../../../server/src/modules/billing/application/views.js').DashboardView} DashboardView
 * @typedef {import('../../../server/src/modules/billing/application/views.js').OrderListView} OrderListView
 * @typedef {import('../../../server/src/modules/billing/application/views.js').OrderView} OrderView
 * @typedef {import('../../../server/src/modules/billing/application/views.js').InvoicePreview} InvoicePreview
 * @typedef {import('../../../server/src/modules/billing/application/views.js').InvoiceView} InvoiceView
 * @typedef {{ id: string, name: string, email: string, role: import('./labels.js').Role }} User
 */

export const meQuery = () =>
  queryOptions({
    queryKey: ['me'],
    queryFn: /** @returns {Promise<User>} */ () => apiFetch('/api/auth/me'),
    staleTime: Infinity,
  });

export const dashboardQuery = () =>
  queryOptions({
    queryKey: [...BILLING, 'dashboard'],
    queryFn: /** @returns {Promise<DashboardView>} */ () => apiFetch('/api/dashboard'),
  });

/** @param {URLSearchParams} search filters, sort and page, named as in the API */
export const ordersQuery = (search) => {
  const query = search.toString();
  return queryOptions({
    queryKey: [...BILLING, 'orders', query],
    queryFn: /** @returns {Promise<OrderListView>} */ () => apiFetch(query ? `/api/orders?${query}` : '/api/orders'),
    placeholderData: keepPreviousData,
  });
};

/** Every order in one answer, as far as the API goes (100 is its largest page). */
export const allOrdersQuery = () => ordersQuery(new URLSearchParams({ pageSize: '100' }));

/** @param {string} soNumber */
export const orderQuery = (soNumber) =>
  queryOptions({
    queryKey: [...BILLING, 'order', soNumber],
    queryFn: /** @returns {Promise<OrderView>} */ () => apiFetch(`/api/orders/${encodeURIComponent(soNumber)}`),
  });

/**
 * The invoice that could be created now. Never from the cache: people invoice
 * by it.
 * @param {string} soNumber
 */
export const invoicePreviewQuery = (soNumber) =>
  queryOptions({
    queryKey: ['invoice-preview', soNumber],
    queryFn: /** @returns {Promise<InvoicePreview>} */ () =>
      apiFetch(`/api/orders/${encodeURIComponent(soNumber)}/invoice-preview`),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnReconnect: false,
  });
