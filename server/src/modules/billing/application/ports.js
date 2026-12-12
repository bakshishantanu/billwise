/**
 * The ports of the billing use cases: plain objects passed in by `app.js`.
 */

/**
 * An invoice is stored whole, as it was sent: later changes to its sales order
 * or customer don't reach it, and reading it needs nothing else.
 * @typedef {import('./views.js').InvoiceView} Invoice
 */

/**
 * Where an invoice came from: kept with it, not part of what it says.
 * @typedef {object} InvoiceOrigin
 * @property {string} idempotencyKey
 * @property {string} createdBy user id
 * @property {Date} createdAt
 */

/**
 * @typedef {object} Invoices
 * @property {(soNumbers: string[]) => Promise<Invoice[]>} findBySalesOrders by invoice number
 * @property {(invoiceNumber: string) => Promise<Invoice | null>} findByNumber
 * @property {(idempotencyKey: string) => Promise<Invoice | null>} findByKey
 * @property {(page: { page: number, pageSize: number }) => Promise<{ items: import('./views.js').InvoiceListItem[], total: number }>} list
 *   newest first: by date, then by number
 * @property {(session: Session) => Promise<string>} takeNumber
 *   the next invoice number. Until the transaction ends, every other one that takes a number has to wait.
 * @property {(session: Session) => Promise<void>} keepOut
 *   until the transaction ends, every other one that takes a number has to wait; uses up no number
 * @property {(invoice: Invoice, origin: InvoiceOrigin, session: Session) => Promise<void>} insert
 */

/**
 * @typedef {object} LegacySheet
 * @property {string} asOf the day it was taken, ISO day
 * @property {Array<{ soNumber: string, billablePaise: number, note: string }>} rows
 */

/** @typedef {() => Promise<LegacySheet>} ReadLegacySheet */

/** @typedef {import('mongoose').ClientSession} Session passed through to the adapters, never used by a use case */

/** @typedef {<T>(work: (session: Session) => Promise<T>) => Promise<T>} InTransaction may run `work` more than once */

/**
 * @typedef {import('../../orders/application/readSalesOrders.js').Viewer} Viewer
 * @typedef {import('../../orders/application/readSalesOrders.js').SalesOrder} SalesOrder
 */

/** @typedef {(viewer: Viewer) => Promise<SalesOrder[]>} ListSalesOrders only the orders the viewer may see */
/** @typedef {(viewer: Viewer, soNumber: string) => Promise<SalesOrder | null>} GetSalesOrder null when the viewer may not see it */
/** @typedef {(ids: string[]) => Promise<Map<string, string>>} FindNames names by id or code */

export {};
