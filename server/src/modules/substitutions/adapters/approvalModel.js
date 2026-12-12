import { Schema } from 'mongoose';

const approvalSchema = new Schema({
  soNumber: { type: String, required: true },
  soLine: { type: Number, required: true },
  orderedPart: { type: String, required: true },
  // Without any supplier prefix.
  substitutePart: { type: String, required: true },
  approvedBy: { type: String, required: true },
  // ISO day, YYYY-MM-DD.
  approvedOn: { type: String, required: true },
  recordedBy: { type: Schema.Types.ObjectId, required: true },
  sourceNote: { type: String, default: '' },
  // False once revoked; the record itself stays.
  active: { type: Boolean, required: true },
});
approvalSchema.index({ soNumber: 1, soLine: 1, active: 1 });

/** @param {import('mongoose').Connection} connection */
export const approvalModel = (connection) => connection.model('SubstitutionApproval', approvalSchema);
