/**
 * Short names for the codes the API sends, for chips, badges and filters. The
 * full sentence always comes from the server (`explanation`, `label`).
 */

/**
 * @typedef {import('../../../server/src/modules/billing/domain/types.js').HoldCode} HoldCode
 * @typedef {import('../../../server/src/modules/billing/domain/types.js').RepStatusCode} RepStatusCode
 * @typedef {import('../../../server/src/modules/billing/domain/types.js').LineStatus} LineStatus
 */

/** @typedef {'owner' | 'billing' | 'purchasing' | 'sales_rep'} Role */

/** @type {Record<HoldCode, string>} */
export const HOLD_LABELS = {
  HELD_CUSTOMER_POLICY: 'Waiting for whole order',
  SUBSTITUTION_UNAPPROVED: 'Wrong part shipped',
  UNKNOWN_UOM: 'Unit not recognised',
  CANCELLED_BUT_SHIPPED: 'Cancelled but shipped',
};

/** @type {Record<string, string>} what the rules can say about the lines of a supplier's file */
export const LINE_WARNING_LABELS = { ...HOLD_LABELS, OVER_SHIPPED: 'More shipped than ordered' };

/** @type {Record<string, string>} */
export const WARNING_LABELS = {
  MISSING_BILLING_CONTACT: 'No billing contact',
};

/** @type {Record<RepStatusCode, string>} in the order an order goes through them */
export const ORDER_STATUS_LABELS = {
  WAITING_ON_SUPPLIER: 'Waiting on supplier',
  PARTLY_SHIPPED: 'Partly shipped',
  READY_TO_BILL: 'Ready to bill',
  ON_HOLD: 'On hold',
  BILLED: 'Billed',
  CANCELLED: 'Cancelled',
};

/** @type {Record<LineStatus, string>} */
export const LINE_STATUS_LABELS = {
  BILLABLE: 'Ready to bill',
  INVOICED: 'Billed',
  NOT_SHIPPED: 'Not shipped yet',
  PARTIALLY_SHIPPED: 'Partly shipped',
  HELD_CUSTOMER_POLICY: 'On hold',
  SUBSTITUTION_UNAPPROVED: 'On hold',
  UNKNOWN_UOM: 'On hold',
  CANCELLED: 'Cancelled',
  CANCELLED_BUT_SHIPPED: 'Cancelled but shipped',
};

/** @type {Record<import('../../../server/src/modules/shipments/application/ports.js').ImportStatus, string>} */
export const IMPORT_STATUS_LABELS = {
  queued: 'Waiting',
  processing: 'Reading',
  completed: 'Imported',
  failed: 'Rejected',
};

/** @type {Record<'APPROVED' | 'REVOKED', string>} */
export const APPROVAL_STATUS_LABELS = { APPROVED: 'Approved', REVOKED: 'Revoked' };

/** @type {Record<import('../../../server/src/modules/billing/domain/types.js').Cause['kind'], string>} */
export const CAUSE_LABELS = {
  OVER_BILLING: 'Over-billing risk',
  MISSED_REVENUE: 'Missed revenue',
};

/** Whether a customer takes an invoice for part of an order. @param {{ allowPartialInvoices: boolean }} policy */
export const partialInvoicesLabel = ({ allowPartialInvoices }) => (allowPartialInvoices ? 'Accepted' : 'Not accepted');

/** @type {Record<Role, string>} also names the owner of a hold: who acts next */
export const ROLE_LABELS = {
  owner: 'Owner',
  billing: 'Billing',
  purchasing: 'Purchasing',
  sales_rep: 'Sales rep',
};
