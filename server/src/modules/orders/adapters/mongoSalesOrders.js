import { salesOrderModel } from './salesOrderModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/readSalesOrders.js').SalesOrders}
 */
export function createMongoSalesOrders(connection) {
  const SalesOrder = salesOrderModel(connection);
  return {
    async find(filter) {
      const orders = await SalesOrder.find(filter).sort({ soNumber: 1 }).lean();
      return orders.map(({ soNumber, customerCode, customerPo, repId, lines }) => ({
        soNumber,
        customerCode,
        customerPo,
        repId: repId.toString(),
        lines: lines.toSorted((a, b) => a.soLine - b.soLine),
      }));
    },
  };
}
