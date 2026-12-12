/**
 * The ports of the substitutions use cases: plain objects and functions passed in by `app.js`.
 */

/**
 * A customer's consent to one substitute part on one SO line.
 * @typedef {object} SubstitutionApproval
 * @property {string} soNumber
 * @property {number} soLine
 * @property {string} orderedPart
 * @property {string} substitutePart our own part number, without any supplier prefix
 * @property {string} approvedBy the customer's contact
 * @property {string} approvedOn ISO day
 * @property {string} recordedBy user id
 * @property {string} sourceNote where the approval can be found, e.g. "Email of 11 December"
 * @property {boolean} active false once revoked
 */

/** @typedef {SubstitutionApproval & { id: string }} StoredApproval */

/**
 * @typedef {object} Approvals
 * @property {(soNumbers: string[]) => Promise<import('./findApprovals.js').Approval[]>} findBySalesOrders
 * @property {(page: { page: number, pageSize: number }) => Promise<{ items: StoredApproval[], total: number }>} list last recorded first
 * @property {(id: string, session: Session) => Promise<StoredApproval | null>} findById
 * @property {(approval: SubstitutionApproval, session: Session) => Promise<StoredApproval | null>} insert
 *   null when the line already has an active approval of that part; the transaction is then lost
 * @property {(id: string, session: Session) => Promise<void>} deactivate
 */

/**
 * Whether goods shipped under an approval are on an invoice. No invoice can be created until the transaction ends.
 * @typedef {(viewer: Viewer, approval: SubstitutionApproval, session: Session) => Promise<boolean>} IsSubstituteInvoiced
 */

/** @typedef {import('../../billing/application/ports.js').InTransaction} InTransaction */

/** @typedef {(part: string, supplierCode: string) => Promise<string>} FindOwnPartNumber */

/**
 * @typedef {import('../../orders/application/readSalesOrders.js').Viewer} Viewer
 * @typedef {import('../../orders/application/readSalesOrders.js').SalesOrder} SalesOrder
 * @typedef {import('../../orders/application/findPoLines.js').PoLine} PoLine
 * @typedef {import('mongoose').ClientSession} Session passed through to the adapters, never used by a use case
 */

export {};
