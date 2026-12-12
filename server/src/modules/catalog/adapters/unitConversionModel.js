import { Schema } from 'mongoose';

const unitConversionSchema = new Schema({
  // Null for a rule that holds for every part, e.g. 1 DZ = 12 EA.
  part: { type: String, default: null },
  fromUnit: { type: String, required: true },
  toUnit: { type: String, required: true },
  factor: { type: Number, required: true },
});
unitConversionSchema.index({ part: 1, fromUnit: 1, toUnit: 1 }, { unique: true });

/** @param {import('mongoose').Connection} connection */
export const unitConversionModel = (connection) => connection.model('UnitConversion', unitConversionSchema);
