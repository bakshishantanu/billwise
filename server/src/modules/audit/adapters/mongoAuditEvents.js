import { auditEventModel } from './auditEventModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/recordAuditEvent.js').AuditEvents}
 */
export function createMongoAuditEvents(connection) {
  const AuditEvent = auditEventModel(connection);
  return {
    async insert(event, session) {
      await AuditEvent.create([event], { session });
    },
  };
}
