/**
 * The order table's filters, sort and page live in the address, named as in
 * `GET /api/orders`, so Back and a shared link work.
 */

/** @typedef {import('../../../../server/src/modules/billing/application/views.js').OrderListItem} OrderListItem */
/** @typedef {'soNumber' | 'customer' | 'billable' | 'held' | 'outstanding'} SortField the sorts the API accepts */

const FILTERS = ['status', 'customer', 'rep', 'supplier', 'q'];
const KNOWN = new Set([...FILTERS, 'sort', 'page']);
const AMOUNTS = new Set(['billable', 'held', 'outstanding']);

/**
 * The part of the address the API understands.
 * @param {URLSearchParams} params
 */
export const readSearch = (params) => new URLSearchParams([...params].filter(([key, value]) => KNOWN.has(key) && value));

/** @param {URLSearchParams} params */
export const hasFilters = (params) => FILTERS.some((key) => params.get(key));

/**
 * @param {URLSearchParams} params
 * @param {Record<string, string | null>} changes null or "" takes a key away; anything but a page change goes back to page 1
 */
export function changeSearch(params, changes) {
  const next = readSearch(params);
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
