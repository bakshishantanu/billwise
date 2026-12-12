import { Schema } from 'mongoose';

const shipmentLineSchema = new Schema({
  fileId: { type: Schema.Types.ObjectId, required: true, index: true },
  rowNumber: { type: Number, required: true },
  // As the supplier wrote them. Dates are ISO days (YYYY-MM-DD).
  fileDate: { type: String, required: true },
  supplier: { type: String, required: true },
  shipmentId: { type: String, required: true },
  shipLine: { type: Number, required: true },
  poNumber: { type: String, required: true },
  poLine: { type: Number, required: true },
  partShipped: { type: String, required: true },
  qty: { type: Number, required: true },
  uom: { type: String, required: true },
  shipDate: { type: String, required: true },
  carrier: { type: String, default: '' },
  tracking: { type: String, required: true },
  // Worked out on import. A line counts when it is matched and has no duplicateOf.
  dedupeKey: { type: String, required: true, index: true },
  normalisedPart: { type: String, required: true },
  matchStatus: { type: String, enum: ['matched', 'unmatched'], required: true },
  duplicateOf: { type: Schema.Types.ObjectId, default: null },
  duplicateWarning: { type: Boolean, required: true },
});
shipmentLineSchema.index({ poNumber: 1, poLine: 1 });

/** @param {import('mongoose').Connection} connection */
export const shipmentLineModel = (connection) => connection.model('ShipmentLine', shipmentLineSchema);
