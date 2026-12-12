import { queryOrders } from './orderListQuery.js';
import { orderListItem, orderView } from './orderViews.js';

/**
 * Reads orders with their figures, always as one viewer may see them.
 * @param {{
 *   listSalesOrders: import('./ports.js').ListSalesOrders,
 *   loadBillability: import('./loadBillability.js').LoadBillability,
 *   loadOrder: import('./loadOrder.js').LoadOrder,
 *   findSupplierNames: import('./ports.js').FindNames,
 *   findUserNames: import('./ports.js').FindNames
 * }} deps
 */
export function createReadOrders({ listSalesOrders, loadBillability, loadOrder, findSupplierNames, findUserNames }) {
  /**
   * The names the views show for a set of orders.
   * @param {import('./loadBillability.js').OrderWithBillability[]} orders
   * @returns {Promise<import('./orderViews.js').Names>}
   */
  async function namesFor(orders) {
    const supplierCodes = orders.flatMap(({ poLines }) => poLines.map((line) => line.supplierCode));
    const [suppliers, reps] = await Promise.all([
      findSupplierNames([...new Set(supplierCodes)]),
      findUserNames([...new Set(orders.map(({ order }) => order.repId))]),
    ]);
    return { suppliers, reps };
  }

  return {
    /**
     * @param {import('./ports.js').Viewer} viewer
     * @param {import('./orderListQuery.js').OrderListQuery} query
     */
    listOrders: async (viewer, query) => {
      const orders = await loadBillability(await listSalesOrders(viewer));
      const names = await namesFor(orders);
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
      const loaded = await loadOrder(viewer, soNumber);
      return orderView(loaded, await namesFor([loaded]));
    },
  };
}
