import { deriveQueues, splitHandled, supplierCodes } from '../domain/queues.js';

/**
 * Works out the exception queues afresh on every call (nothing but the
 * acknowledgements is stored) and splits off what was handled.
 * @param {{
 *   listOrderFigures: import('./ports.js').ListOrderFigures,
 *   findUnmatchedShipmentLines: import('./ports.js').FindUnmatchedShipmentLines,
 *   findSupplierNames: import('./ports.js').FindNames,
 *   findUserNames: import('./ports.js').FindNames,
 *   acks: Pick<import('./ports.js').ExceptionAcks, 'list'>
 * }} deps
 */
export function createListExceptions({ listOrderFigures, findUnmatchedShipmentLines, findSupplierNames, findUserNames, acks }) {
  /** @param {import('./ports.js').Viewer} viewer */
  async function currentQueues(viewer) {
    const [orders, unmatched] = await Promise.all([listOrderFigures(viewer), findUnmatchedShipmentLines()]);
    const supplierNames = await findSupplierNames(supplierCodes({ orders, unmatched }));
    return deriveQueues({ orders, unmatched, supplierNames });
  }

  /**
   * @param {import('./ports.js').Viewer} viewer
   * @returns {Promise<{ queues: import('../domain/queues.js').Queues, handled: import('../domain/queues.js').HandledItem[] }>}
   */
  async function listExceptions(viewer) {
    const [queues, stored] = await Promise.all([currentQueues(viewer), acks.list()]);
    const names = await findUserNames([...new Set(stored.map((ack) => ack.handledBy))]);
    return splitHandled(
      queues,
      stored.map(({ kind, refId, note, handledBy, handledAt }) => ({
        kind,
        refId,
        note,
        handledBy: { id: handledBy, name: names.get(handledBy) ?? '' },
        handledAt: handledAt.toISOString(),
      })),
    );
  }

  return { currentQueues, listExceptions };
}
