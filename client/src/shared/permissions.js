/** Who may do what. The server is the real guard; this keeps dead ends off the screen. */

const INVOICING_ROLES = new Set(['owner', 'billing']);
const CUSTOMER_ROLES = new Set(['owner', 'billing']);
const APPROVING_ROLES = new Set(['owner', 'billing', 'purchasing']);

/** Who may create and read invoices. @param {import('./labels.js').Role | undefined} role */
export const canInvoice = (role) => INVOICING_ROLES.has(role);

/** Who may read customers and change their billing policy. @param {import('./labels.js').Role | undefined} role */
export const canManageCustomers = (role) => CUSTOMER_ROLES.has(role);

/** Who may record and revoke substitute approvals. @param {import('./labels.js').Role | undefined} role */
export const canApproveSubstitutes = (role) => APPROVING_ROLES.has(role);
