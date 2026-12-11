/**
 * The single line status, chosen by the precedence table in design §7.1
 * step 7: the first matching row wins.
 */

/**
 * @typedef {import('./types.js').LineStatus} LineStatus
 * @typedef {import('./types.js').HoldCode} HoldCode
 */

/** Hold codes that can become a line's status (row 5), in tie-break order. */
const STATUS_HOLDS = /** @type {const} */ (['SUBSTITUTION_UNAPPROVED', 'UNKNOWN_UOM']);

/**
 * @param {object} facts
 * @param {boolean} facts.cancelled
 * @param {number} facts.ordered
 * @param {number} facts.shipped
 * @param {number} facts.invoiced
 * @param {number} facts.billable after any policy hold
 * @param {Array<{ code: HoldCode, qty: number }>} facts.holds
 * @returns {LineStatus}
 */
export function lineStatus({ cancelled, ordered, shipped, invoiced, billable, holds }) {
  /** @param {HoldCode} code */
  const heldQty = (code) => holds.find((hold) => hold.code === code)?.qty ?? 0;

  if (cancelled) {
    return shipped > 0 ? 'CANCELLED_BUT_SHIPPED' : 'CANCELLED';
  }
  if (invoiced >= ordered) {
    return 'INVOICED';
  }
  if (heldQty('HELD_CUSTOMER_POLICY') > 0) {
    return 'HELD_CUSTOMER_POLICY';
  }
  if (billable === 0) {
    let winner = null;
    for (const code of STATUS_HOLDS) {
      if (heldQty(code) > 0 && (winner === null || heldQty(code) > heldQty(winner))) {
        winner = code;
      }
    }
    if (winner) {
      return winner;
    }
  }
  if (shipped === 0) {
    return 'NOT_SHIPPED';
  }
  return shipped < ordered ? 'PARTIALLY_SHIPPED' : 'BILLABLE';
}
