import { findCauses, sumPaise } from '../domain/index.js';

/**
 * Compares the legacy sheet with what Billwise says was billable on the day
 * the sheet was taken, and names the cause of each difference (ADR-0007).
 * @param {{
 *   listSalesOrders: import('./ports.js').ListSalesOrders,
 *   loadBillability: import('./loadBillability.js').LoadBillability,
 *   readLegacySheet: import('./ports.js').ReadLegacySheet
 * }} deps
 */
export function createCheckSpreadsheet({ listSalesOrders, loadBillability, readLegacySheet }) {
  /**
   * @param {import('./ports.js').Viewer} viewer
   * @returns {Promise<import('./views.js').SpreadsheetCheckView>}
   */
  return async (viewer) => {
    const [salesOrders, { asOf, rows }] = await Promise.all([listSalesOrders(viewer), readLegacySheet()]);
    const [thatDay, today] = await Promise.all([loadBillability(salesOrders, { asOf }), loadBillability(salesOrders)]);
    const sheetRows = new Map(rows.map((row) => [row.soNumber, row]));
    const orders = thatDay.map((loaded) => compareOrder(loaded, sheetRows.get(loaded.order.soNumber)));
    const causes = orders.flatMap((order) => order.causes);
    /** @param {import('../domain/index.js').Cause['kind']} kind */
    const totalOfKind = (kind) =>
      sumPaise(causes.filter((cause) => cause.kind === kind).map((cause) => cause.amountPaise));
    return {
      asOf,
      sheetPaise: sumPaise(orders.map((order) => order.sheetPaise)),
      billwisePaise: sumPaise(orders.map((order) => order.billwisePaise)),
      overBillingPaise: totalOfKind('OVER_BILLING'),
      missedRevenuePaise: totalOfKind('MISSED_REVENUE'),
      unexplainedPaise: sumPaise(orders.map((order) => order.unexplainedPaise)),
      netPaise: sumPaise(orders.map((order) => order.differencePaise)),
      liveBillablePaise: sumPaise(today.map(({ result }) => result.totals.billablePaise)),
      orders,
    };
  };
}

/**
 * @param {import('./loadBillability.js').OrderWithBillability} loaded as of the sheet's date
 * @param {{ billablePaise: number, note: string }} [sheetRow] none when the order isn't on the sheet
 * @returns {import('./views.js').SpreadsheetCheckRow}
 */
function compareOrder({ order, customer, result }, { billablePaise: sheetPaise, note } = { billablePaise: 0, note: '' }) {
  const billwisePaise = result.totals.billablePaise;
  const differencePaise = billwisePaise - sheetPaise;
  return {
    soNumber: order.soNumber,
    customer: { code: customer.code, name: customer.name },
    sheetPaise,
    billwisePaise,
    differencePaise,
    note,
    ...findCauses({ order, result, differencePaise }),
  };
}
