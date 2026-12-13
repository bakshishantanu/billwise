import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { apiFetch } from './api.js';

/**
 * Everything the client reads from the API, in one place. What an invoice, an
 * import, an approval or a billing policy can change is kept under one key, so
 * it is refreshed in one go.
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
 * @typedef {import('../../../server/src/modules/billing/application/views.js').InvoiceListView} InvoiceListView
 * @typedef {import('../../../server/src/modules/billing/application/views.js').SpreadsheetCheckView} SpreadsheetCheckView
 * @typedef {{ items: import('../../../server/src/modules/substitutions/application/viewApprovals.js').ApprovalView[], page: number, pageSize: number, total: number }} ApprovalListView
 * @typedef {import('../../../server/src/modules/catalog/application/findCustomers.js').Customer} Customer
 * @typedef {{ items: Customer[], page: number, pageSize: number, total: number }} CustomerListView
 * @typedef {import('../../../server/src/modules/audit/domain/actions.js').Action} AuditAction
 * @typedef {{ id: string, name: string, email: string, role: import('./labels.js').Role }} User
 */

/**
 * A supplier's file and how its import went. JSON carries the upload time as text.
 * @typedef {Omit<import('../../../server/src/modules/shipments/application/ports.js').ImportJob, 'uploadedAt'> & { uploadedAt: string }} ImportJob
 * @typedef {ImportJob & { lineWarnings: import('../../../server/src/modules/shipments/application/ports.js').LineWarning[] }} ImportView
 *   one import also says what the rules make of its order lines
 * @typedef {{ items: ImportJob[], page: number, pageSize: number, total: number }} ImportListView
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

/** @param {string} page */
export const invoicesQuery = (page) =>
  queryOptions({
    queryKey: [...BILLING, 'invoices', page],
    queryFn: /** @returns {Promise<InvoiceListView>} */ () => apiFetch(`/api/invoices?page=${page}`),
    placeholderData: keepPreviousData,
  });

/** @param {string} invoiceNumber */
export const invoiceQuery = (invoiceNumber) =>
  queryOptions({
    queryKey: [...BILLING, 'invoice', invoiceNumber],
    queryFn: /** @returns {Promise<InvoiceView>} */ () => apiFetch(`/api/invoices/${encodeURIComponent(invoiceNumber)}`),
  });

/** The substitutes customers agreed to, last recorded first. @param {string} page */
export const approvalsQuery = (page) =>
  queryOptions({
    queryKey: [...BILLING, 'substitutions', page],
    queryFn: /** @returns {Promise<ApprovalListView>} */ () => apiFetch(`/api/substitutions?page=${page}`),
    placeholderData: keepPreviousData,
  });

/** Who is billed, and how, by name. @param {string} page */
export const customersQuery = (page) =>
  queryOptions({
    queryKey: [...BILLING, 'customers', page],
    queryFn: /** @returns {Promise<CustomerListView>} */ () => apiFetch(`/api/customers?page=${page}`),
    placeholderData: keepPreviousData,
  });

/** @param {string} code */
export const customerQuery = (code) =>
  queryOptions({
    queryKey: [...BILLING, 'customer', code],
    queryFn: /** @returns {Promise<Customer>} */ () => apiFetch(`/api/customers/${encodeURIComponent(code)}`),
  });

/**
 * The purchasing exceptions, worked out afresh by the server on every read.
 * Under the billing key: an import, an invoice or an approval changes them.
 * @typedef {Awaited<ReturnType<ReturnType<typeof import('../../../server/src/modules/exceptions/application/listExceptions.js').createListExceptions>['listExceptions']>>} ExceptionsView
 */
export const exceptionsQuery = () =>
  queryOptions({
    queryKey: [...BILLING, 'exceptions'],
    queryFn: /** @returns {Promise<ExceptionsView>} */ () => apiFetch('/api/exceptions'),
  });

/**
 * An audit event. JSON carries its time as text.
 * @typedef {Omit<import('../../../server/src/modules/audit/application/listAuditEvents.js').AuditEventView, 'at' | 'before' | 'after'>
 *   & { at: string, before: any, after: any }} AuditEvent what `before` and `after` hold depends on the action
 * @typedef {{ items: AuditEvent[], page: number, pageSize: number, total: number }} AuditLogView
 */

/** Who changed what, newest first. @param {{ page: string, action: string }} wanted no action means every one */
export const auditQuery = ({ page, action }) => {
  const query = new URLSearchParams({ page, ...(action && { action }) }).toString();
  return queryOptions({
    queryKey: [...BILLING, 'audit', query],
    queryFn: /** @returns {Promise<AuditLogView>} */ () => apiFetch(`/api/audit?${query}`),
    placeholderData: keepPreviousData,
  });
};

export const spreadsheetCheckQuery = () =>
  queryOptions({
    queryKey: [...BILLING, 'spreadsheet-check'],
    queryFn: /** @returns {Promise<SpreadsheetCheckView>} */ () => apiFetch('/api/spreadsheet-check'),
  });

const IMPORTS = ['imports'];
const POLL_MS = 1000;
const UNFINISHED = new Set(['queued', 'processing']);

/** @param {ImportJob} job */
export const isUnfinished = ({ status }) => UNFINISHED.has(status);

/** The files suppliers sent, newest first. Asks again only while one is being imported. @param {string} page */
export const importsQuery = (page) =>
  queryOptions({
    queryKey: [...IMPORTS, 'list', page],
    queryFn: /** @returns {Promise<ImportListView>} */ () => apiFetch(`/api/imports?page=${page}`),
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) => (state.data?.items.some(isUnfinished) ? POLL_MS : false),
  });

/** One import and its report. Asks again only while it is unfinished. @param {string} fileId */
export const importQuery = (fileId) =>
  queryOptions({
    queryKey: [...IMPORTS, 'one', fileId],
    queryFn: /** @returns {Promise<ImportView>} */ () => apiFetch(`/api/imports/${fileId}`),
    refetchInterval: ({ state }) => (state.data && isUnfinished(state.data) ? POLL_MS : false),
  });

/**
 * After an upload: the list has new files, and an old report may be out of date,
 * because a rejected file that is sent again keeps its id.
 * @param {import('@tanstack/react-query').QueryClient} queryClient
 */
export const refreshImports = (queryClient) => {
  queryClient.removeQueries({ queryKey: [...IMPORTS, 'one'], type: 'inactive' });
  return queryClient.invalidateQueries({ queryKey: IMPORTS });
};
