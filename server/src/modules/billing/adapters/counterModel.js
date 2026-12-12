import { Schema } from 'mongoose';

/** The last number used in a sequence. `_id` names the sequence; there is one, "invoice". */
const counterSchema = new Schema({
  _id: { type: String, required: true },
  seq: { type: Number, required: true },
  // Grows when a transaction keeps others from taking a number without taking one itself.
  locks: { type: Number, default: 0 },
});

/** @param {import('mongoose').Connection} connection */
export const counterModel = (connection) => connection.model('Counter', counterSchema);
