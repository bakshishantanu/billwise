/**
 * The order table's filters, sort and page live in the address, named as in
 * `GET /api/orders`, so Back and a shared link work. `view` is the dashboard's
 * own: how it shows the customers to invoice. No change to the orders takes it away.
 */

/** @typedef {import('../../../../server/src/modules/billing/application/views.js').OrderListItem} OrderListItem */
/** @typedef {'chart' | 'table'} CustomerView */
/** @typedef {'soNumber' | 'customer' | 'billable' | 'held' | 'outstanding'} SortField the sorts the API accepts */

const FILTERS = ['status', 'customer', 'rep', 'supplier', 'q'];
const VIEW = 'view';
const API_KEYS = new Set([...FILTERS, 'sort', 'page']);
const ALL_KEYS = new Set([...API_KEYS, VIEW]);
const AMOUNTS = new Set(['billable', 'held', 'outstanding']);

/** Only these keys, where they say something. @param {URLSearchParams} params @param {Set<string>} keys */
const pick = (params, keys) => new URLSearchParams([...params].filter(([key, value]) => keys.has(key) && value));

/** The part of the address the API understands. @param {URLSearchParams} params */
export const readSearch = (params) => pick(params, API_KEYS);

/** @param {URLSearchParams} params @returns {CustomerView} */
export const readView = (params) => (params.get(VIEW) === 'table' ? 'table' : 'chart');

/**
 * Leaves the orders as they are, on the page they are on.
 * @param {URLSearchParams} params
 * @param {CustomerView} view the chart is what one gets without asking
 */
export function changeView(params, view) {
  const next = new URLSearchParams(params);
  if (view === 'chart') {
    next.delete(VIEW);
  } else {
    next.set(VIEW, view);
  }
  return next;
}

/** Every order again, in the first order. @param {URLSearchParams} params */
export const clearSearch = (params) => pick(params, new Set([VIEW]));

/** @param {URLSearchParams} params */
export const hasFilters = (params) => FILTERS.some((key) => params.get(key));

/**
 * @param {URLSearchParams} params
 * @param {Record<string, string | null>} changes null or "" takes a key away; anything but a page change goes back to page 1
 */
export function changeSearch(params, changes) {
  const next = pick(params, ALL_KEYS);
  next.delete('page');
  for (const [key, value] of Object.entries(changes)) {
    if (value && !(key === 'page' && value === '1')) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
  }
  return next;
}

/**
 * The sort after a click on a column: text from A, amounts from the largest;
 * a second click turns it round.
 * @param {string | null} current
 * @param {SortField} field
 */
export function nextSort(current, field) {
  const first = AMOUNTS.has(field) ? `-${field}` : field;
  const second = AMOUNTS.has(field) ? field : `-${field}`;
  return current === first ? second : first;
}

/**
 * @param {Array<{ value: string, label: string }>} choices
 */
const distinctByName = (choices) =>
  [...new Map(choices.map((choice) => [choice.value, choice])).values()].toSorted((a, b) => a.label.localeCompare(b.label));

/**
 * The customers, reps and suppliers to filter by: the API has no lists of them,
 * so they come from the orders themselves.
 * @param {OrderListItem[]} items
 */
export const filterChoices = (items) => ({
  customers: distinctByName(items.map(({ customer }) => ({ value: customer.code, label: customer.name }))),
  reps: distinctByName(items.map(({ rep }) => ({ value: rep.id, label: rep.name }))),
  suppliers: distinctByName(items.flatMap(({ suppliers }) => suppliers.map(({ code, name }) => ({ value: code, label: name })))),
});
