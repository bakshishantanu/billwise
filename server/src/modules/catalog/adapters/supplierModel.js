import { Schema } from 'mongoose';

const supplierSchema = new Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  // What the supplier puts in front of Meridian's part numbers, e.g. "VG-"; "" for none.
  partPrefix: { type: String, default: '' },
  notes: { type: String, default: '' },
});

/** @param {import('mongoose').Connection} connection */
export const supplierModel = (connection) => connection.model('Supplier', supplierSchema);
