import { AppError } from '../../../shared/errors.js';
import { findItem } from '../domain/queues.js';

/**
 * Marks one exception item as handled, with a note. The item stays in the
 * Handled list for good; an acknowledgement is never deleted.
 * @param {{
 *   currentQueues: (viewer: import('./ports.js').Viewer) => Promise<import('../domain/queues.js').Queues>,
 *   acks: Pick<import('./ports.js').ExceptionAcks, 'insert'>,
 *   findUserNames: import('./ports.js').FindNames,
 *   recordAuditEvent: import('../../audit/application/recordAuditEvent.js').RecordAuditEvent,
 *   inTransaction: import('./ports.js').InTransaction,
 *   clock: import('../../../shared/clock.js').Clock
 * }} deps
 */
export function createHandleException({ currentQueues, acks, findUserNames, recordAuditEvent, inTransaction, clock }) {
  /**
   * @param {import('./ports.js').Viewer} viewer
   * @param {{ kind: import('../domain/queues.js').Kind, refId: string, note: string }} request
   * @returns {Promise<import('../domain/queues.js').HandledItem>}
   */
  return async (viewer, { kind, refId, note }) => {
    const item = findItem(await currentQueues(viewer), kind, refId);
    if (!item) {
      throw new AppError('NOT_FOUND', `There is no ${kind} item ${refId}.`, { status: 404 });
    }
    const ack = { kind, refId, note, handledBy: viewer.id, handledAt: clock.now() };

    await inTransaction(async (session) => {
      if (!(await acks.insert(ack, session))) {
        throw new AppError('ALREADY_HANDLED', `${refId} is already handled.`, { status: 409 });
      }
      await recordAuditEvent(
        {
          actorId: viewer.id,
          action: 'exception.handled',
          entity: 'exception',
          entityId: `${kind}:${refId}`,
          before: null,
          after: { kind, refId, note },
        },
        session,
      );
    });

    const names = await findUserNames([viewer.id]);
    return {
      kind,
      refId,
      note,
      handledBy: { id: viewer.id, name: names.get(viewer.id) ?? '' },
      handledAt: ack.handledAt.toISOString(),
      item,
    };
  };
}
