/**
 * The ports of the billing use cases: plain objects passed in by `app.js`.
 */

/**
 * @typedef {object} InvoiceLine
 * @property {number} soLine
 * @property {number} qty in the SO unit
 * @property {number} unitPricePaise
 * @property {number} amountPaise
 * @property {string} note e.g. "ordered PH-MTR, shipped approved substitute PH-MTR-B"
 */

/**
 * @typedef {object} Invoice
 * @property {string} invoiceNumber
 * @property {string} soNumber
 * @property {string} customerPo
 * @property {string} invoiceDate ISO day
 * @property {InvoiceLine[]} lines
 * @property {number} totalPaise
 */

/**
 * @typedef {object} Invoices
 * @property {(soNumbers: string[]) => Promise<Invoice[]>} findBySalesOrders by invoice number
 * @property {(invoiceNumber: string) => Promise<Invoice | null>} findByNumber
 * @property {(idempotencyKey: string) => Promise<Invoice | null>} findByKey
 * @property {(page: { page: number, pageSize: number }) => Promise<{ items: Invoice[], total: number }>} list
 *   newest first: by date, then by number
 * @property {(session: Session) => Promise<string>} takeNumber
 *   the next invoice number. Until the transaction ends, every other one that takes a number has to wait.
 * @property {(invoice: Invoice, idempotencyKey: string, session: Session) => Promise<void>} insert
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
