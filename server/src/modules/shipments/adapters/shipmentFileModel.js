import { Schema } from 'mongoose';

const shipmentFileSchema = new Schema({
  fileName: { type: String, required: true },
  // Read from the file name; null when the name is not a shipment file's.
  supplier: { type: String, default: null },
  fileDate: { type: String, default: null },
  // SHA-256 of the bytes: the same content is one shipment file, whatever its name.
  contentHash: { type: String, required: true, unique: true },
  // Null until sign-in exists and for files loaded by a script.
  uploadedBy: { type: Schema.Types.ObjectId, default: null },
  uploadedAt: { type: Date, required: true },
  status: { type: String, enum: ['queued', 'processing', 'completed', 'failed'], required: true },
  report: { type: Schema.Types.Mixed, default: null },
  error: { type: String, default: null },
});

/** @typedef {import('mongoose').InferSchemaType<typeof shipmentFileSchema> & { _id: import('mongoose').Types.ObjectId }} StoredShipmentFile */

/** @param {import('mongoose').Connection} connection */
export const shipmentFileModel = (connection) => connection.model('ShipmentFile', shipmentFileSchema);
