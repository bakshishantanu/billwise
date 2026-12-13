/**
 * An audit event as the API answers it.
 * @typedef {Omit<import('./recordAuditEvent.js').StoredAuditEvent, 'actorId'> & { actor: { id: string, name: string } }} AuditEventView
 */

/**
 * Reads the audit log, a page at a time, with the names of the people in it.
 * @param {{
 *   auditEvents: Pick<import('./recordAuditEvent.js').AuditEvents, 'list'>,
 *   findUserNames: (ids: string[]) => Promise<Map<string, string>>
 * }} deps
 */
export function createListAuditEvents({ auditEvents, findUserNames }) {
  /**
   * @param {import('./recordAuditEvent.js').AuditEventQuery} query
   * @returns {Promise<{ items: AuditEventView[], total: number }>}
   */
  return async (query) => {
    const { items, total } = await auditEvents.list(query);
    const names = await findUserNames([...new Set(items.map(({ actorId }) => actorId))]);
    return {
      items: items.map(({ actorId, ...event }) => ({
        ...event,
        actor: { id: actorId, name: names.get(actorId) ?? actorId },
      })),
      total,
    };
  };
}
