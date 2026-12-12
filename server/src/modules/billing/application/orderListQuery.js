/**
 * The order list's filters, search, sorting and paging, done in memory over
 * computed orders because most of them depend on computed figures (design §7.8).
 */

/** @typedef {import('./views.js').OrderListItem} OrderListItem */

/**
 * One order, and what the list searches but doesn't show.
 * @typedef {object} OrderRow
 * @property {OrderListItem} item
 * @property {string[]} parts ordered part numbers
 */

/**
 * @typedef {object} OrderListQuery
 * @property {number} page from 1
 * @property {number} pageSize
 * @property {string} sort one of `ORDER_SORTS`
 * @property {import('../domain/types.js').RepStatusCode} [status]
 * @property {string} [customer] code
 * @property {string} [rep] user id
 * @property {string} [supplier] code
 * @property {string} [q] part of an SO number, customer name, customer PO or ordered part number
 */

/**
 * @param {OrderRow[]} rows
 * @param {OrderListQuery} query
 * @returns {import('./views.js').OrderListView}
 */
export function queryOrders(rows, query) {
  const found = rows.filter((row) => matches(row, query));
  const sorted = found.map((row) => row.item).toSorted(inOrder(query.sort));
  const { page, pageSize } = query;
  const start = (page - 1) * pageSize;
  return { items: sorted.slice(start, start + pageSize), page, pageSize, total: sorted.length };
}

/**
 * @param {OrderListItem} a
 * @param {OrderListItem} b
 */
const bySoNumber = (a, b) => a.soNumber.localeCompare(b.soNumber);

/** @type {Record<string, (a: OrderListItem, b: OrderListItem) => number>} */
const SORTS = {
  soNumber: bySoNumber,
  customer: (a, b) => a.customer.name.localeCompare(b.customer.name),
  billable: (a, b) => a.totals.billablePaise - b.totals.billablePaise,
  held: (a, b) => a.totals.heldPaise - b.totals.heldPaise,
  outstanding: (a, b) => a.totals.outstandingPaise - b.totals.outstandingPaise,
};

/** Every accepted `sort`: each key of `SORTS`, as it is and with "-" for descending. */
export const ORDER_SORTS = Object.keys(SORTS).flatMap((key) => [key, `-${key}`]);

/**
 * Ties always go by SO number, so every order has one place and pages never
 * overlap.
 * @param {string} sort one of `ORDER_SORTS`
 * @returns {(a: OrderListItem, b: OrderListItem) => number}
 */
function inOrder(sort) {
  const descending = sort.startsWith('-');
  const compare = SORTS[descending ? sort.slice(1) : sort];
  return (a, b) => (descending ? compare(b, a) : compare(a, b)) || bySoNumber(a, b);
}

/**
 * Every filter given must hold.
 * @param {OrderRow} row
 * @param {OrderListQuery} query
 */
function matches({ item, parts }, { status, customer, rep, supplier, q }) {
  return (
    (!status || item.status.code === status) &&
    (!customer || item.customer.code === customer) &&
    (!rep || item.rep.id === rep) &&
    (!supplier || item.suppliers.some(({ code }) => code === supplier)) &&
    (!q || [item.soNumber, item.customer.name, item.customerPo, ...parts].some((text) => contains(text, q)))
  );
}

/**
 * Plain text, not a pattern: "(" and "." only find themselves.
 * @param {string} text
 * @param {string} part
 */
const contains = (text, part) => text.toLowerCase().includes(part.toLowerCase());
