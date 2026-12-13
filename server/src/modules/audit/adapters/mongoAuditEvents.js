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
    async list({ action, page, pageSize }) {
      const wanted = action ? { action } : {};
      const [events, total] = await Promise.all([
        // Ids grow with time, so they keep the order of events of one moment.
        AuditEvent.find(wanted)
          .sort({ at: -1, _id: -1 })
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .select('-__v')
          .lean(),
        AuditEvent.countDocuments(wanted),
      ]);
      return {
        items: events.map(({ _id, actorId, ...event }) => ({ id: _id.toString(), actorId: actorId.toString(), ...event })),
        total,
      };
    },
  };
}
