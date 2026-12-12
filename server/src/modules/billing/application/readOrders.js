import { AppError } from '../../../shared/errors.js';
import { queryOrders } from './orderListQuery.js';
import { orderListItem, orderView } from './orderViews.js';

/**
 * Reads orders with their figures, always as one viewer may see them.
 * @param {{
 *   listSalesOrders: import('./ports.js').ListSalesOrders,
 *   getSalesOrder: import('./ports.js').GetSalesOrder,
 *   loadBillability: import('./loadBillability.js').LoadBillability,
 *   findSupplierNames: import('./ports.js').FindNames,
 *   findUserNames: import('./ports.js').FindNames
 * }} deps
 */
export function createReadOrders({ listSalesOrders, getSalesOrder, loadBillability, findSupplierNames, findUserNames }) {
  /**
   * Loads the figures of sales orders and the names the views show.
   * @param {import('./ports.js').SalesOrder[]} salesOrders
   */
  async function load(salesOrders) {
    const orders = await loadBillability(salesOrders);
    const supplierCodes = orders.flatMap(({ poLines }) => poLines.map((line) => line.supplierCode));
    const [supplierNames, repNames] = await Promise.all([
      findSupplierNames([...new Set(supplierCodes)]),
      findUserNames([...new Set(salesOrders.map((order) => order.repId))]),
    ]);
    return { orders, names: { suppliers: supplierNames, reps: repNames } };
  }

  return {
    /**
     * @param {import('./ports.js').Viewer} viewer
     * @param {import('./orderListQuery.js').OrderListQuery} query
     */
    listOrders: async (viewer, query) => {
      const { orders, names } = await load(await listSalesOrders(viewer));
      const rows = orders.map((loaded) => ({
        item: orderListItem(loaded, names),
        parts: loaded.order.lines.map((line) => line.part),
      }));
      return queryOrders(rows, query);
    },

    /**
     * @param {import('./ports.js').Viewer} viewer
     * @param {string} soNumber
     */
    getOrder: async (viewer, soNumber) => {
      const order = await getSalesOrder(viewer, soNumber);
      if (!order) {
        // Also another rep's order, so the message must not say which it is.
        throw new AppError('NOT_FOUND', 'No sales order with this number.', { status: 404 });
      }
      const { orders, names } = await load([order]);
      return orderView(orders[0], names);
    },
  };
}
