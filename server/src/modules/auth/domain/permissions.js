/**
 * Who may do what (PRD §3.2). Everything else asks `can` instead of comparing
 * roles. The one exception is which sales orders a rep sees, in `orders`.
 */

export const ROLES = /** @type {const} */ (['owner', 'billing', 'purchasing', 'sales_rep']);

/** @typedef {typeof ROLES[number]} Role */

/** @typedef {keyof typeof ROLES_BY_PERMISSION} Permission */

const ROLES_BY_PERMISSION = {
  // A sales rep reads only their own sales orders: the orders module sees to that.
  'orders:read': ['owner', 'billing', 'purchasing', 'sales_rep'],
  'dashboard:read': ['owner', 'billing', 'purchasing'],
  'shipments:import': ['owner', 'billing', 'purchasing'],
  'exceptions:manage': ['owner', 'billing', 'purchasing'],
  'substitutions:manage': ['owner', 'billing', 'purchasing'],
  'invoice:create': ['owner', 'billing'],
  'invoice:read': ['owner', 'billing'],
  'customers:manage': ['owner', 'billing'],
  'spreadsheet-check:read': ['owner', 'billing'],
  'audit:read': ['owner', 'billing'],
};

/**
 * @param {Role} role
 * @param {Permission} permission
 * @returns {boolean}
 */
export function can(role, permission) {
  return ROLES_BY_PERMISSION[permission].includes(role);
}
