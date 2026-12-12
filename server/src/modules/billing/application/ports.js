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

export {};
