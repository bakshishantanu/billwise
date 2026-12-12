/**
 * What billing needs of a substitution approval.
 * @typedef {object} Approval
 * @property {string} soNumber
 * @property {number} soLine
 * @property {string} substitutePart
 * @property {boolean} active false once revoked
 */

/**
 * Port: where substitution approvals are kept.
 * @typedef {object} Approvals
 * @property {(soNumbers: string[]) => Promise<Approval[]>} findBySalesOrders
 */

/**
 * Lets other modules read the approvals of a set of sales orders. Revoked ones
 * are included: the caller looks at `active`.
 * @param {{ approvals: Approvals }} ports
 */
export function createFindApprovals({ approvals }) {
  return (/** @type {string[]} */ soNumbers) => approvals.findBySalesOrders(soNumbers);
}
