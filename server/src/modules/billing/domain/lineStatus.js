/**
 * The single line status, chosen by the precedence table in design §7.1
 * step 7: the first matching row wins.
 */

/**
 * @typedef {import('./types.js').LineStatus} LineStatus
 * @typedef {import('./types.js').HoldCode} HoldCode
 */

/**
 * Hold codes that can become a line's status (row 5). The first one present
 * wins: their quantities can be in different units, so they are not compared.
 */
const STATUS_HOLDS = /** @type {const} */ (['SUBSTITUTION_UNAPPROVED', 'UNKNOWN_UOM']);

/**
 * @param {object} facts
 * @param {boolean} facts.cancelled
 * @param {number} facts.ordered
 * @param {number} facts.shipped
 * @param {number} facts.invoiced
 * @param {number} facts.billable after any policy hold
 * @param {Array<{ code: HoldCode }>} facts.holds
 * @returns {LineStatus}
 */
export function lineStatus({ cancelled, ordered, shipped, invoiced, billable, holds }) {
  /** @param {HoldCode} code */
  const isHeld = (code) => holds.some((hold) => hold.code === code);

  if (cancelled) {
    // Row 1: anything shipped against it, whatever its part or unit (R3).
    return isHeld('CANCELLED_BUT_SHIPPED') ? 'CANCELLED_BUT_SHIPPED' : 'CANCELLED';
  }
  if (invoiced >= ordered) {
    return 'INVOICED';
  }
  if (isHeld('HELD_CUSTOMER_POLICY')) {
    return 'HELD_CUSTOMER_POLICY';
  }
  const rowFive = billable === 0 ? STATUS_HOLDS.find(isHeld) : undefined;
  if (rowFive) {
    return rowFive;
  }
  if (shipped === 0) {
    return 'NOT_SHIPPED';
  }
  return shipped < ordered ? 'PARTIALLY_SHIPPED' : 'BILLABLE';
}
