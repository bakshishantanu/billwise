/**
 * A stored acknowledgement as the API shows it: who handled it by id and name,
 * and when as an ISO time. A user who no longer exists is named by their id.
 * @param {import('./ports.js').ExceptionAck} ack
 * @param {Map<string, string>} userNames by user id
 * @returns {import('../domain/handled.js').Ack}
 */
export const toHandledView = ({ kind, refId, note, handledBy, handledAt }, userNames) => ({
  kind,
  refId,
  note,
  handledBy: { id: handledBy, name: userNames.get(handledBy) ?? handledBy },
  handledAt: handledAt.toISOString(),
});
