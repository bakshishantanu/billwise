import { AppError } from '../../../shared/errors.js';

/** @typedef {ReturnType<typeof createLoadOrder>} LoadOrder */

/**
 * One sales order with its figures, as one viewer may see it.
 * @param {{
 *   getSalesOrder: import('./ports.js').GetSalesOrder,
 *   loadBillability: import('./loadBillability.js').LoadBillability
 * }} deps
 */
export function createLoadOrder({ getSalesOrder, loadBillability }) {
  /**
   * @param {import('./ports.js').Viewer} viewer
   * @param {string} soNumber
   */
  return async (viewer, soNumber) => {
    const order = await getSalesOrder(viewer, soNumber);
    if (!order) {
      // Also another rep's order, so the message must not say which it is.
      throw new AppError('NOT_FOUND', 'No sales order with this number.', { status: 404 });
    }
    const [loaded] = await loadBillability([order]);
    return loaded;
  };
}
