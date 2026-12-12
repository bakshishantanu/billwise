/**
 * @typedef {object} LineQuantity
 * @property {number} soLine
 * @property {number} qty in the SO unit
 */

/**
 * Whether an invoice may be created for exactly these lines, given what is
 * billable now. Returns what is wrong, or null when nothing is.
 * @param {object} facts
 * @param {LineQuantity[]} facts.requested at most one entry per SO line, each with a quantity of at least 1
 * @param {LineQuantity[]} facts.billable every line with anything billable now
 * @param {boolean} facts.allowPartialInvoices the customer's billing policy
 * @returns {'BILLABLE_CHANGED' | 'PARTIAL_NOT_ALLOWED' | null}
 */
export function checkInvoiceRequest({ requested, billable, allowPartialInvoices }) {
  const billableQty = new Map(billable.map(({ soLine, qty }) => [soLine, qty]));
  if (requested.some(({ soLine, qty }) => qty > (billableQty.get(soLine) ?? 0))) {
    return 'BILLABLE_CHANGED';
  }
  const requestedQty = new Map(requested.map(({ soLine, qty }) => [soLine, qty]));
  const inFull = billable.every(({ soLine, qty }) => requestedQty.get(soLine) === qty);
  if (!allowPartialInvoices && !inFull) {
    return 'PARTIAL_NOT_ALLOWED';
  }
  return null;
}
