/**
 * What billing needs of a substitution approval.
 * @typedef {object} Approval
 * @property {string} soNumber
 * @property {number} soLine
 * @property {string} substitutePart
 * @property {boolean} active false once revoked
 */

/**
 * Lets other modules read the approvals of a set of sales orders. Revoked ones
 * are included: the caller looks at `active`.
 * @param {{ approvals: Pick<import('./ports.js').Approvals, 'findBySalesOrders'> }} ports
 */
export function createFindApprovals({ approvals }) {
  return (/** @type {string[]} */ soNumbers) => approvals.findBySalesOrders(soNumbers);
}
