import { Schema } from 'mongoose';

const invoiceLineSchema = new Schema(
  {
    soLine: { type: Number, required: true },
    qty: { type: Number, required: true },
    unitPricePaise: { type: Number, required: true },
    amountPaise: { type: Number, required: true },
    note: { type: String, default: '' },
  },
  { _id: false },
);

const invoiceSchema = new Schema({
  invoiceNumber: { type: String, required: true, unique: true },
  soNumber: { type: String, required: true, index: true },
  customerPo: { type: String, required: true },
  // ISO day, YYYY-MM-DD.
  invoiceDate: { type: String, required: true },
  lines: [invoiceLineSchema],
  totalPaise: { type: Number, required: true },
});

/** @param {import('mongoose').Connection} connection */
export const invoiceModel = (connection) => connection.model('Invoice', invoiceSchema);
