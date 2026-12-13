/**
 * What the billing API answers. The client is built against these shapes.
 * Money is integer paise; dates are ISO days (YYYY-MM-DD). What Meridian pays
 * suppliers (the PO unit cost) is never part of an answer.
 */

/**
 * @typedef {import('../domain/types.js').Cause} Cause
 * @typedef {import('../domain/types.js').HoldCode} HoldCode
 * @typedef {import('../domain/types.js').LineResult} LineResult
 * @typedef {import('../domain/types.js').OrderTotals} OrderTotals
 * @typedef {import('../domain/types.js').RepStatus} RepStatus
 * @typedef {import('../domain/types.js').Warning} Warning
 */

/** @typedef {{ code: string, name: string }} Party a customer or supplier */
/** @typedef {{ id: string, name: string }} Rep */

/**
 * `GET /api/dashboard`
 * @typedef {object} DashboardView
 * @property {number} billablePaise
 * @property {number} readyOrders orders with anything billable
 * @property {CustomerBillable[]} billableByCustomer adds up to `billablePaise`; largest first, then by name
 * @property {number} heldPaise
 * @property {number} unvaluedHolds holds whose value is unknown, left out of the amounts
 * @property {HeldReason[]} heldByReason largest first
 * @property {number} invoicedThisMonthPaise by invoice date, in the current month in India
 */

/**
 * @typedef {object} CustomerBillable a customer with anything billable
 * @property {Party} customer
 * @property {number} amountPaise
 * @property {number} orders the customer's orders with anything billable
 */

/**
 * @typedef {object} HeldReason
 * @property {HoldCode} code
 * @property {number} amountPaise 0 when the value of every hold with this code is unknown
 * @property {number} orders orders with a hold of this code
 */

/**
 * `GET /api/orders`
 * @typedef {object} OrderListView
 * @property {OrderListItem[]} items
 * @property {number} page
 * @property {number} pageSize
 * @property {number} total orders that match, on all pages
 */

/**
 * @typedef {object} OrderListItem
 * @property {string} soNumber
 * @property {string} customerPo the customer's own reference
 * @property {Party} customer
 * @property {Rep} rep
 * @property {Party[]} suppliers by code
 * @property {RepStatus} status
 * @property {HoldCode[]} holdCodes distinct codes on the order's lines
 * @property {Warning[]} warnings
 * @property {OrderTotals} totals
 */

/**
 * `GET /api/orders/:so`
 * @typedef {object} OrderView
 * @property {string} soNumber
 * @property {string} customerPo
 * @property {Rep} rep
 * @property {Party & {
 *   billingContact: { name: string, email: string } | null,
 *   policy: { allowPartialInvoices: boolean, paymentTermsDays: number }
 * }} customer
 * @property {RepStatus} status
 * @property {boolean} complete every active line has shipped at least its ordered quantity
 * @property {Warning[]} warnings
 * @property {OrderTotals} totals
 * @property {OrderLineView[]} lines in SO-line order
 */

/**
 * The engine's figures for a line, what was ordered, and where the figures
 * come from. `flags` also holds one `DUPLICATE_SHIPMENT_IGNORED` for each
 * duplicate shipment line.
 * @typedef {LineResult & {
 *   part: string,
 *   description: string,
 *   unit: string,
 *   unitPricePaise: number,
 *   lineNote: string,
 *   trace: { poLines: TracePoLine[], invoiceLines: TraceInvoiceLine[] }
 * }} OrderLineView
 */

/**
 * @typedef {object} TracePoLine
 * @property {string} poNumber
 * @property {number} poLine
 * @property {Party} supplier
 * @property {string} supplierPart
 * @property {number} qty in `uom`
 * @property {string} uom
 * @property {TraceShipmentLine[]} shipmentLines by file date, then row
 */

/**
 * @typedef {object} TraceShipmentLine
 * @property {string} id
 * @property {string} fileName
 * @property {number} rowNumber
 * @property {string} shipmentId
 * @property {string} shipDate
 * @property {string} carrier
 * @property {string} tracking
 * @property {string} partShipped as the supplier wrote it
 * @property {number} qty in `uom`
 * @property {string} uom
 * @property {boolean} counted false when it must not be billed, e.g. a duplicate
 * @property {{ fileName: string, rowNumber: number, shipmentId: string } | null} duplicateOf the line it repeats
 */

/**
 * @typedef {object} TraceInvoiceLine
 * @property {string} invoiceNumber
 * @property {string} invoiceDate
 * @property {number} qty in the SO unit
 * @property {number} amountPaise
 * @property {string} note
 */

/**
 * `GET /api/orders/:so/invoice-preview`: the invoice that could be created now.
 * Also the one item in `details` of a 409 `BILLABLE_CHANGED`, where `lines` is
 * empty when nothing is billable any more.
 * @typedef {object} InvoicePreview
 * @property {string} soNumber
 * @property {string} customerPo
 * @property {Party & { billingContact: { name: string, email: string } | null }} customer
 * @property {boolean} allowPartialInvoices false: every line must be invoiced in full, so quantities are locked
 * @property {Warning[]} warnings as on the order
 * @property {InvoiceLineView[]} lines the billable lines at their full billable quantity, in SO-line order
 * @property {number} totalPaise
 */

/**
 * @typedef {object} InvoiceLineView
 * @property {number} soLine
 * @property {string} part
 * @property {string} description
 * @property {string} unit the SO unit
 * @property {number} qty
 * @property {number} unitPricePaise
 * @property {number} amountPaise
 * @property {string} note "" when there is nothing to say, else e.g.
 *   "ordered PH-MTR, shipped approved substitute PH-MTR-B"
 */

/**
 * `POST /api/invoices` and `GET /api/invoices/:number`
 * @typedef {InvoiceListItem & { lines: InvoiceLineView[] }} InvoiceView
 */

/**
 * `GET /api/invoices`
 * @typedef {object} InvoiceListView
 * @property {InvoiceListItem[]} items newest first
 * @property {number} page
 * @property {number} pageSize
 * @property {number} total
 */

/**
 * @typedef {object} InvoiceListItem
 * @property {string} invoiceNumber e.g. "INV-1003"
 * @property {string} invoiceDate
 * @property {string} soNumber
 * @property {string} customerPo
 * @property {Party} customer
 * @property {number} totalPaise
 */

/**
 * `GET /api/spreadsheet-check`: the legacy sheet against Billwise on the day the
 * sheet was taken. The totals are sums of the rows.
 * @typedef {object} SpreadsheetCheckView
 * @property {string} asOf
 * @property {number} sheetPaise
 * @property {number} billwisePaise
 * @property {number} overBillingPaise what the sheet bills but can't be billed
 * @property {number} missedRevenuePaise what the sheet leaves out but can be billed
 * @property {number} unexplainedPaise signed, like `netPaise`
 * @property {number} netPaise Billwise minus the sheet = missed revenue − over-billing + unexplained
 * @property {number} liveBillablePaise today's figure, the same as on the dashboard
 * @property {SpreadsheetCheckRow[]} orders every order, by SO number, also those that agree
 */

/**
 * @typedef {object} SpreadsheetCheckRow
 * @property {string} soNumber
 * @property {Party} customer
 * @property {number} sheetPaise 0 when the order isn't on the sheet
 * @property {number} billwisePaise
 * @property {number} differencePaise Billwise minus the sheet
 * @property {string} note the sheet's own note, word for word
 * @property {Cause[]} causes in line order; empty when the figures agree
 * @property {number} unexplainedPaise the part of `differencePaise` no cause explains, signed like it
 */

export {};
