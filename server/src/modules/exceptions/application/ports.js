/**
 * The ports of the exceptions use cases: plain objects and functions passed in by `app.js`.
 */

/**
 * That somebody dealt with one exception item, and how.
 * @typedef {object} ExceptionAck
 * @property {import('../domain/queues.js').Kind} kind
 * @property {string} refId
 * @property {string} note
 * @property {string} handledBy user id
 * @property {Date} handledAt
 */

/**
 * @typedef {object} ExceptionAcks
 * @property {() => Promise<ExceptionAck[]>} list
 * @property {(ack: ExceptionAck, session: Session) => Promise<boolean>} insert
 *   false when the item is already handled; the transaction is then lost
 */

/** @typedef {import('../../billing/application/listOrderFigures.js').ListOrderFigures} ListOrderFigures */
/** @typedef {() => Promise<import('../../shipments/application/ports.js').UnmatchedShipmentLine[]>} FindUnmatchedShipmentLines */
/** @typedef {(ids: string[]) => Promise<Map<string, string>>} FindNames names by id or code */

/**
 * @typedef {import('../../orders/application/readSalesOrders.js').Viewer} Viewer
 * @typedef {import('../../billing/application/ports.js').InTransaction} InTransaction
 * @typedef {import('mongoose').ClientSession} Session passed through to the adapters, never used by a use case
 */

export {};
