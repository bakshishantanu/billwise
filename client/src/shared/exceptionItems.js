/** How exception items are named, on the Exceptions page and in the audit log. */

/** @typedef {import('../../../server/src/modules/exceptions/domain/queues.js').Kind} Kind */

/** @type {Record<Kind, string>} */
export const EXCEPTION_LABELS = {
  'cancelled-but-shipped': 'Cancelled but shipped',
  'unapproved-substitution': 'Unapproved substitutes',
  'unmatched-shipment': 'Unmatched shipments',
  'over-shipment': 'Over-shipments',
  duplicate: 'Duplicates',
  'outstanding-po-line': 'Outstanding PO lines',
};

/**
 * The line an item is about, read from its kind and refId alone.
 * @param {Kind} kind
 * @param {string} refId `SO:line`, `PO:line` or a row id
 * @returns {{ number: string, line: string } | null} null for a shipment row: its refId is a database id, which names nothing
 */
export function lineOfRef(kind, refId) {
  if (kind === 'unmatched-shipment' || kind === 'duplicate') {
    return null;
  }
  const [number, line] = refId.split(':');
  return { number, line };
}
