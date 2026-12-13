/** Every kind of change the audit log keeps. */
export const ACTIONS = /** @type {const} */ ([
  'invoice.created',
  'substitution.recorded',
  'substitution.revoked',
  'exception.handled',
  'customer.policy_changed',
  'import.completed',
]);

/** @typedef {typeof ACTIONS[number]} Action */
