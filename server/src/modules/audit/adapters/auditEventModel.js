import { Schema } from 'mongoose';

const auditEventSchema = new Schema({
  actorId: { type: Schema.Types.ObjectId, required: true },
  action: { type: String, required: true },
  entity: { type: String, required: true },
  entityId: { type: String, required: true },
  // The state of the entity around the change: whatever the action finds worth keeping.
  before: { type: Schema.Types.Mixed, default: null },
  after: { type: Schema.Types.Mixed, default: null },
  at: { type: Date, required: true },
});
auditEventSchema.index({ at: -1, _id: -1 });

/** @param {import('mongoose').Connection} connection */
export const auditEventModel = (connection) => connection.model('AuditEvent', auditEventSchema);
