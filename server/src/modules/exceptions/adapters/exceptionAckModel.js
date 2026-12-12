import { Schema } from 'mongoose';
import { KINDS } from '../domain/queues.js';

const exceptionAckSchema = new Schema({
  kind: { type: String, enum: KINDS, required: true },
  // `<soNumber>:<soLine>`, `<poNumber>:<poLine>` or a shipment line id (design §7.6).
  refId: { type: String, required: true },
  note: { type: String, required: true },
  handledBy: { type: Schema.Types.ObjectId, required: true },
  handledAt: { type: Date, required: true },
});
// An item is handled once, and the acknowledgement is never removed.
exceptionAckSchema.index({ kind: 1, refId: 1 }, { unique: true });

/** @param {import('mongoose').Connection} connection */
export const exceptionAckModel = (connection) => connection.model('ExceptionAck', exceptionAckSchema);
