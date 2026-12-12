/**
 * Shapes the rules engine reads and returns. Typedefs only; adapters turn
 * stored documents into these plain objects (design §7.1, GLOSSARY.md).
 * Money is integer paise; quantities are whole numbers.
 */

/**
 * @typedef {object} SoLine
 * @property {number} soLine line number on the sales order
 * @property {string} part ordered part number
 * @property {string} description
 * @property {number} qty ordered quantity, in `unit`
 * @property {string} unit
 * @property {number} unitPricePaise selling price per `unit`
 * @property {'open' | 'cancelled'} status
 */

/**
 * @typedef {object} SalesOrder
 * @property {string} soNumber
 * @property {string} customerCode
 * @property {SoLine[]} lines
 */

/**
 * @typedef {object} Customer
 * @property {string} code
 * @property {string} name
 * @property {{ name: string, email: string } | null} billingContact
 * @property {{ allowPartialInvoices: boolean }} policy
 */

/**
 * @typedef {object} PoLine
 * @property {string} poNumber
 * @property {number} poLine
 * @property {string} soNumber
 * @property {number} soLine
 * @property {string} part Meridian's part number
 * @property {string} supplierPart the supplier's part number
 */

/**
 * A matched, non-duplicate shipment line (a counted shipment line).
 * @typedef {object} CountedShipmentLine
 * @property {string} poNumber
 * @property {number} poLine
 * @property {string} partShipped as the supplier wrote it
 * @property {string} normalisedPart `partShipped` without the supplier's prefix (shipments domain `normalisePart`)
 * @property {number} qty in `uom`
 * @property {string} uom
 */

/**
 * @typedef {object} InvoiceLine
 * @property {string} soNumber
 * @property {number} soLine
 * @property {number} qty
 */

/**
 * @typedef {object} SubstitutionApproval
 * @property {string} soNumber
 * @property {number} soLine
 * @property {string} substitutePart without any supplier prefix
 * @property {boolean} active false once revoked
 */

/**
 * @typedef {object} BillabilityInput
 * @property {SalesOrder} order
 * @property {Customer} customer
 * @property {PoLine[]} poLines
 * @property {CountedShipmentLine[]} shipmentLines only counted lines: matched and not duplicates
 * @property {InvoiceLine[]} invoiceLines
 * @property {SubstitutionApproval[]} approvals
 * @property {import('./unitConversion.js').UnitConversion[]} conversions
 */

/**
 * @typedef {'BILLABLE' | 'INVOICED' | 'NOT_SHIPPED' | 'PARTIALLY_SHIPPED' | 'HELD_CUSTOMER_POLICY'
 *   | 'SUBSTITUTION_UNAPPROVED' | 'UNKNOWN_UOM' | 'CANCELLED' | 'CANCELLED_BUT_SHIPPED'} LineStatus
 */

/** @typedef {'HELD_CUSTOMER_POLICY' | 'SUBSTITUTION_UNAPPROVED' | 'UNKNOWN_UOM' | 'CANCELLED_BUT_SHIPPED'} HoldCode */

/** @typedef {'UOM_CONVERTED' | 'SUBSTITUTION_APPROVED' | 'OVER_SHIPPED' | 'DUPLICATE_SHIPMENT_IGNORED'} FlagCode */

/** @typedef {'billing' | 'purchasing' | 'sales_rep'} Owner */

/**
 * Quantity on a line that is shipped but can't be invoiced.
 * @typedef {object} Hold
 * @property {HoldCode} code
 * @property {number} qty in `unit`
 * @property {string} unit the SO unit when the quantity converts, else the shipped unit;
 *   quantities in different units are separate holds, never added up
 * @property {number | null} amountPaise the held quantity in the SO unit × SO unit price;
 *   null when it can't be put in the SO unit (no conversion rule), so its value is unknown
 * @property {Owner} owner who acts next
 * @property {string[]} [shippedParts] on `SUBSTITUTION_UNAPPROVED`: what came instead, as on the supplier's papers
 * @property {string} explanation
 */

/**
 * Information about a line that holds nothing back.
 * @typedef {object} Flag
 * @property {FlagCode} code
 * @property {number} [qty]
 * @property {string} [substitutePart] on `SUBSTITUTION_APPROVED`: the part that counted, without supplier prefix
 * @property {number} [shippedQty] on `UOM_CONVERTED`: the quantity before conversion, in the shipped unit
 * @property {string} explanation
 */

/**
 * @typedef {object} Warning
 * @property {'MISSING_BILLING_CONTACT'} code
 * @property {string} explanation
 */

/**
 * @typedef {object} LineResult
 * @property {number} soLine
 * @property {LineStatus} status
 * @property {number} ordered
 * @property {number} shipped counted quantity in the SO unit
 * @property {number} invoiced
 * @property {number} billable
 * @property {number} billablePaise
 * @property {number} invoicedPaise
 * @property {number} outstandingPaise active ordered value neither invoiced nor billable now (0 when cancelled)
 * @property {Hold[]} holds
 * @property {Flag[]} flags
 * @property {string[]} notes invoice-line notes, e.g. "ordered PH-MTR, shipped approved substitute PH-MTR-B"
 */

/**
 * @typedef {'WAITING_ON_SUPPLIER' | 'PARTLY_SHIPPED' | 'READY_TO_BILL' | 'BILLED' | 'ON_HOLD' | 'CANCELLED'} RepStatusCode
 */

/**
 * The one-phrase status a sales rep sees.
 * @typedef {object} RepStatus
 * @property {RepStatusCode} code
 * @property {LineStatus} [reason] the hold behind ON_HOLD
 * @property {string} label e.g. "On hold (wrong part shipped)"
 */

/**
 * @typedef {object} OrderTotals
 * @property {number} billablePaise
 * @property {number} invoicedPaise
 * @property {number} outstandingPaise active ordered value neither invoiced nor billable now
 * @property {number} heldPaise
 * @property {Partial<Record<HoldCode, number>>} heldByReason holds of known value only
 * @property {number} unvaluedHolds how many holds have an unknown value (left out of the amounts)
 */

/**
 * @typedef {object} OrderBillability
 * @property {string} soNumber
 * @property {LineResult[]} lines
 * @property {boolean} complete every active line has shipped at least its ordered quantity
 * @property {Warning[]} warnings
 * @property {OrderTotals} totals
 * @property {RepStatus} repStatus
 */

/**
 * One thing the legacy sheet got wrong on a line.
 * @typedef {object} Cause
 * @property {'OVER_BILLING' | 'MISSED_REVENUE'} kind
 * @property {'DUPLICATE_COUNTED' | 'CANCELLED_BILLED' | 'UNAPPROVED_SUBSTITUTE_BILLED' | 'POLICY_HOLD_BILLED'
 *   | 'SUBSTITUTE_MISSED' | 'UNIT_NOT_CONVERTED'} code
 * @property {number} soLine
 * @property {number} qty in the SO unit; for a duplicate, the repeated row's own quantity
 * @property {number} amountPaise always positive, at the SO unit price
 * @property {string} explanation
 */

export {};
