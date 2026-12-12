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
    async findLinesOfSalesOrders(soNumbers) {
      const wanted = new Set(soNumbers);
      const purchaseOrders = await PurchaseOrder.find({ 'lines.soNumber': { $in: soNumbers } })
        .sort({ poNumber: 1 })
        .lean();
      return purchaseOrders.flatMap(({ poNumber, supplier, lines }) =>
        lines
          .filter((line) => wanted.has(line.soNumber))
          .toSorted((a, b) => a.poLine - b.poLine)
          .map(({ poLine, soNumber, soLine, supplierPart, part, qty, uom }) => ({
            poNumber,
            poLine,
            supplierCode: supplier,
            soNumber,
            soLine,
            supplierPart,
            part,
            qty,
            uom,
          })),
      );
    },
  };
}
