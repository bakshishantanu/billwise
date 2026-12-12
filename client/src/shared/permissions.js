/** Who may create and read invoices. The server is the real guard; this keeps dead ends off the screen. */
const INVOICING_ROLES = new Set(['owner', 'billing']);

/** @param {import('./labels.js').Role | undefined} role */
export const canInvoice = (role) => INVOICING_ROLES.has(role);
