import { counterModel } from './counterModel.js';
import { invoiceModel } from './invoiceModel.js';

const LIST_FIELDS = '-_id invoiceNumber soNumber customerPo customer invoiceDate totalPaise';
const FIELDS = `${LIST_FIELDS} lines`;

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/ports.js').Invoices}
 */
export function createMongoInvoices(connection) {
  const Invoice = invoiceModel(connection);
  const Counter = counterModel(connection);
  return {
    findBySalesOrders: async (soNumbers) =>
      Invoice.find({ soNumber: { $in: soNumbers } })
        .select(FIELDS)
        .sort({ invoiceNumber: 1 })
        .lean(),
    findByNumber: async (invoiceNumber) => Invoice.findOne({ invoiceNumber }).select(FIELDS).lean(),
    findByKey: async (idempotencyKey) => Invoice.findOne({ idempotencyKey }).select(FIELDS).lean(),
    async list({ page, pageSize }) {
      const [items, total] = await Promise.all([
        Invoice.find()
          .select(LIST_FIELDS)
          .sort({ invoiceDate: -1, invoiceNumber: -1 })
          // Compares INV-10000 and INV-9999 as numbers, not as text.
          .collation({ locale: 'en', numericOrdering: true })
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .lean(),
        Invoice.countDocuments(),
      ]);
      return { items, total };
    },
    async takeNumber(session) {
      const counter = await Counter.findByIdAndUpdate(
        'invoice',
        { $inc: { seq: 1 } },
        { session, returnDocument: 'after', lean: true },
      );
      if (!counter) {
        // Starting again at 1 would reuse numbers customers have already seen.
        throw new Error('The invoice counter is missing. Load the seed data again.');
      }
      return `INV-${counter.seq}`;
    },
    async keepOut(session) {
      // Two transactions that write the same document can't both commit.
      await Counter.updateOne({ _id: 'invoice' }, { $inc: { locks: 1 } }, { session });
    },
    async insert(invoice, origin, session) {
      await Invoice.create([{ ...invoice, ...origin }], { session });
    },
  };
}
