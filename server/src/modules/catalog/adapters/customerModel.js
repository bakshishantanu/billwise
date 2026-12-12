import { Schema } from 'mongoose';

const customerSchema = new Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  // Null when nobody is on file to receive invoices.
  billingContact: {
    type: new Schema({ name: { type: String, required: true }, email: { type: String, required: true } }, { _id: false }),
    default: null,
  },
  billingNotes: { type: String, default: '' },
  policy: {
    allowPartialInvoices: { type: Boolean, required: true },
    paymentTermsDays: { type: Number, required: true },
  },
});

/** @param {import('mongoose').Connection} connection */
export const customerModel = (connection) => connection.model('Customer', customerSchema);
