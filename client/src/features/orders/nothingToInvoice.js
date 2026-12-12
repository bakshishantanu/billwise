import { HOLD_LABELS } from '../../shared/labels.js';

/** @type {Partial<Record<import('../../shared/labels.js').RepStatusCode, string>>} */
const FINAL = {
  BILLED: 'This order is fully invoiced.',
  CANCELLED: 'This order is cancelled.',
};

/**
 * Why no invoice can be created now, in one sentence; null when one can. The
 * full story of each hold is the server's explanation on the line.
 * @param {import('../../shared/queries.js').OrderView} order
 */
export function nothingToInvoice({ status, totals, lines }) {
  if (totals.billablePaise > 0) {
    return null;
  }
  const reasons = new Set(lines.flatMap(({ holds }) => holds.map(({ code }) => HOLD_LABELS[code].toLowerCase())));
  if (FINAL[status.code]) {
    return FINAL[status.code];
  }
  if (reasons.size > 0) {
    return `What has shipped is held back: ${[...reasons].join(', ')}.`;
  }
  return status.code === 'WAITING_ON_SUPPLIER'
    ? 'The supplier has not shipped anything yet.'
    : 'Everything shipped so far is already invoiced.';
}
