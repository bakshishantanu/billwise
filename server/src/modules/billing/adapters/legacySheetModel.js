import { Schema } from 'mongoose';

const legacySheetRowSchema = new Schema({
  soNumber: { type: String, required: true, unique: true },
  billablePaise: { type: Number, required: true },
  note: { type: String, default: '' },
});

/** What is true of the whole sheet. One document, with `_id` "sheet". */
const legacySheetSchema = new Schema({
  _id: { type: String, required: true },
  // ISO day, YYYY-MM-DD.
  asOf: { type: String, required: true },
});

/** @param {import('mongoose').Connection} connection */
export const legacySheetRowModel = (connection) => connection.model('LegacySheetRow', legacySheetRowSchema);

/** @param {import('mongoose').Connection} connection */
export const legacySheetModel = (connection) => connection.model('LegacySheet', legacySheetSchema);
