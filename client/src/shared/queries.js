import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { apiFetch } from './api.js';

/**
 * Everything the client reads from the API, in one place, so that a change on
 * the server side knows which keys to refresh.
 */

/**
 * @typedef {import('../../../server/src/modules/billing/application/views.js').DashboardView} DashboardView
 * @typedef {import('../../../server/src/modules/billing/application/views.js').OrderListView} OrderListView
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
    queryKey: ['dashboard'],
    queryFn: /** @returns {Promise<DashboardView>} */ () => apiFetch('/api/dashboard'),
  });

/** @param {URLSearchParams} search filters, sort and page, named as in the API */
export const ordersQuery = (search) => {
  const query = search.toString();
  return queryOptions({
    queryKey: ['orders', query],
    queryFn: /** @returns {Promise<OrderListView>} */ () => apiFetch(query ? `/api/orders?${query}` : '/api/orders'),
    placeholderData: keepPreviousData,
  });
};

/** Every order in one answer, as far as the API goes (100 is its largest page). */
export const allOrdersQuery = () => ordersQuery(new URLSearchParams({ pageSize: '100' }));
