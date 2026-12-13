/** @typedef {ReturnType<typeof createRecordAuditEvent>} RecordAuditEvent */

/**
 * Lets other modules record a change inside the transaction that makes it, so
 * there is never one without the other.
 * @param {{ auditEvents: Pick<import('./ports.js').AuditEvents, 'insert'>, clock: import('../../../shared/clock.js').Clock }} deps
 */
export function createRecordAuditEvent({ auditEvents, clock }) {
  return (/** @type {import('./ports.js').AuditEvent} */ event, /** @type {import('./ports.js').Session} */ session) =>
    auditEvents.insert({ ...event, at: clock.now() }, session);
}
