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
 */

/**
 * @typedef {import('../../orders/application/readSalesOrders.js').Viewer} Viewer
 * @typedef {import('../../orders/application/readSalesOrders.js').SalesOrder} SalesOrder
 */

/** @typedef {(viewer: Viewer) => Promise<SalesOrder[]>} ListSalesOrders only the orders the viewer may see */
/** @typedef {(viewer: Viewer, soNumber: string) => Promise<SalesOrder | null>} GetSalesOrder null when the viewer may not see it */
/** @typedef {(ids: string[]) => Promise<Map<string, string>>} FindNames names by id or code */

export {};
