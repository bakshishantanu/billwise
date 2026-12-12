import { purchaseOrderModel } from './purchaseOrderModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/findPoLines.js').PurchaseOrders}
 */
export function createMongoPurchaseOrders(connection) {
  const PurchaseOrder = purchaseOrderModel(connection);
  return {
    async findByNumbers(poNumbers) {
      return PurchaseOrder.find({ poNumber: { $in: poNumbers } }).lean();
    },
  };
}
