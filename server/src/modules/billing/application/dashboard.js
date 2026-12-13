import { isoDayInIndia } from '../../../shared/clock.js';
import { sumPaise } from '../domain/index.js';
import { holdCodes } from './holdCodes.js';

/**
 * The dashboard's figures over every order the viewer may see.
 * @param {{
 *   listSalesOrders: import('./ports.js').ListSalesOrders,
 *   loadBillability: import('./loadBillability.js').LoadBillability,
 *   clock: import('../../../shared/clock.js').Clock
 * }} deps
 */
export function createGetDashboard({ listSalesOrders, loadBillability, clock }) {
  return async (/** @type {import('./ports.js').Viewer} */ viewer) => {
    const orders = await loadBillability(await listSalesOrders(viewer));
    const month = isoDayInIndia(clock.now()).slice(0, 'YYYY-MM'.length);
    return summariseOrders(orders, month);
  };
}

/** @typedef {Pick<import('./loadBillability.js').OrderWithBillability, 'customer' | 'result' | 'invoices'>} OrderFigures */

/**
 * @param {OrderFigures[]} orders
 * @param {string} month the month `invoicedThisMonthPaise` is about, YYYY-MM
 * @returns {import('./views.js').DashboardView}
 */
export function summariseOrders(orders, month) {
  const totals = orders.map((order) => order.result.totals);
  const ready = orders.filter((order) => order.result.totals.billablePaise > 0);
  const invoices = orders.flatMap((order) => order.invoices);
  return {
    billablePaise: sumPaise(totals.map((each) => each.billablePaise)),
    readyOrders: ready.length,
    billableByCustomer: billableByCustomer(ready),
    heldPaise: sumPaise(totals.map((each) => each.heldPaise)),
    unvaluedHolds: totals.reduce((count, each) => count + each.unvaluedHolds, 0),
    heldByReason: heldByReason(orders.map((order) => order.result)),
    invoicedThisMonthPaise: sumPaise(
      invoices.filter((invoice) => invoice.invoiceDate.startsWith(`${month}-`)).map((invoice) => invoice.totalPaise),
    ),
  };
}

/**
 * @param {OrderFigures[]} ready orders with anything billable
 * @returns {import('./views.js').CustomerBillable[]}
 */
const billableByCustomer = (ready) =>
  [...Map.groupBy(ready, (order) => order.customer.code).values()]
    .map((orders) => ({
      customer: { code: orders[0].customer.code, name: orders[0].customer.name },
      amountPaise: sumPaise(orders.map((order) => order.result.totals.billablePaise)),
      orders: orders.length,
    }))
    .toSorted((a, b) => b.amountPaise - a.amountPaise || a.customer.name.localeCompare(b.customer.name));

/**
 * @param {import('../domain/index.js').OrderBillability[]} results
 * @returns {import('./views.js').HeldReason[]}
 */
function heldByReason(results) {
  /** @type {Map<import('./holdCodes.js').HoldCode, import('./views.js').HeldReason>} */
  const reasons = new Map();
  for (const result of results) {
    for (const code of holdCodes(result)) {
      const { amountPaise, orders } = reasons.get(code) ?? { amountPaise: 0, orders: 0 };
      const held = result.totals.heldByReason[code] ?? 0;
      reasons.set(code, { code, amountPaise: amountPaise + held, orders: orders + 1 });
    }
  }
  return [...reasons.values()].toSorted((a, b) => b.amountPaise - a.amountPaise);
}
