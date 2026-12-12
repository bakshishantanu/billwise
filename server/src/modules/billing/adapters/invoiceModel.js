import { Schema } from 'mongoose';

// Mongoose drops fields a schema doesn't have. An invoice must be stored whole, so here they are errors.
const strict = 'throw';

const invoiceLineSchema = new Schema(
  {
    soLine: { type: Number, required: true },
    part: { type: String, required: true },
    description: { type: String, required: true },
    unit: { type: String, required: true },
    qty: { type: Number, required: true },
    unitPricePaise: { type: Number, required: true },
    amountPaise: { type: Number, required: true },
    note: { type: String, default: '' },
  },
  { _id: false, strict },
);

const invoiceSchema = new Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    soNumber: { type: String, required: true, index: true },
    customerPo: { type: String, required: true },
    customer: {
      code: { type: String, required: true },
      name: { type: String, required: true },
    },
    // ISO day, YYYY-MM-DD.
    invoiceDate: { type: String, required: true },
    lines: [invoiceLineSchema],
    totalPaise: { type: Number, required: true },
    idempotencyKey: { type: String },
    // Unknown for the invoices sent before Billwise.
    createdBy: { type: Schema.Types.ObjectId, default: null },
    createdAt: { type: Date, default: null },
  },
  { strict },
);
// Only invoices that have a key: the seeded ones were created without.
invoiceSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
);

/** @param {import('mongoose').Connection} connection */
export const invoiceModel = (connection) => connection.model('Invoice', invoiceSchema);
