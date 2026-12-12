/** Who may do what. The server is the real guard; this keeps dead ends off the screen. */

/** Who may create and read invoices. */
const INVOICING_ROLES = new Set(['owner', 'billing']);

/** @param {import('./labels.js').Role | undefined} role */
export const canInvoice = (role) => INVOICING_ROLES.has(role);

/** Who may record and revoke substitute approvals: everyone in the office. @param {import('./labels.js').Role | undefined} role */
export const canApproveSubstitutes = (role) => role !== undefined && role !== 'sales_rep';
