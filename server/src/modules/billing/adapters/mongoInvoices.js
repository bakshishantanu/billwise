import { invoiceModel } from './invoiceModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/ports.js').Invoices}
 */
export function createMongoInvoices(connection) {
  const Invoice = invoiceModel(connection);
  return {
    findBySalesOrders: async (soNumbers) =>
      Invoice.find({ soNumber: { $in: soNumbers } })
        .select('-_id invoiceNumber soNumber customerPo invoiceDate lines totalPaise')
        .sort({ invoiceNumber: 1 })
        .lean(),
  };
}
