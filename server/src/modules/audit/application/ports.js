/**
 * One change somebody made.
 * @typedef {object} AuditEvent
 * @property {string} actorId the user who made the change
 * @property {import('../domain/actions.js').Action} action
 * @property {string} entity e.g. "invoice"
 * @property {string} entityId the entity's own number or code, e.g. "INV-1003"
 * @property {object | null} before null when the entity is new
 * @property {object | null} after
 */

/** @typedef {AuditEvent & { id: string, at: Date }} StoredAuditEvent */

/** @typedef {{ action?: import('../domain/actions.js').Action, page: number, pageSize: number }} AuditEventQuery */

/** @typedef {import('mongoose').ClientSession} Session passed through to the adapter */

/**
 * Port: where audit events are kept.
 * @typedef {object} AuditEvents
 * @property {(event: AuditEvent & { at: Date }, session: Session) => Promise<void>} insert
 * @property {(query: AuditEventQuery) => Promise<{ items: StoredAuditEvent[], total: number }>} list newest first
 */

export {};
