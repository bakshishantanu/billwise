/**
 * The exception queues as the page names them, in tab order.
 * @typedef {import('../../../../server/src/modules/exceptions/domain/queues.js').Kind} Kind
 * @typedef {Record<string, any> & { kind: Kind, refId: string }} ExceptionItem one item, as the API answers it
 * @typedef {import('../../shared/queries.js').ExceptionsView['handled'][number]} HandledItem
 */

/** @type {Array<{ kind: Kind, label: string, empty: string, hint: string }>} */
export const QUEUES = [
  {
    kind: 'cancelled-but-shipped',
    label: 'Cancelled but shipped',
    empty: 'Nothing shipped against a cancelled line',
    hint: 'These goods can’t be billed, so they go back to the supplier.',
  },
  {
    kind: 'unapproved-substitution',
    label: 'Unapproved substitutes',
    empty: 'No unapproved substitutes',
    hint: 'Another part came than the one ordered. It is held until the customer agrees to it.',
  },
  {
    kind: 'unmatched-shipment',
    label: 'Unmatched shipments',
    empty: 'Every shipment row matches a PO line',
    hint: 'These rows name a PO or PO line that doesn’t exist, so they count for no order.',
  },
  {
    kind: 'over-shipment',
    label: 'Over-shipments',
    empty: 'No over-shipments',
    hint: 'More came than was ordered. Only what was ordered can be billed.',
  },
  {
    kind: 'duplicate',
    label: 'Duplicates',
    empty: 'No duplicate rows',
    hint: 'A supplier sent the same shipment again. The repeat is ignored.',
  },
  {
    kind: 'outstanding-po-line',
    label: 'Outstanding PO lines',
    empty: 'Nothing is waiting on a supplier',
    hint: 'What suppliers still have to ship, by supplier.',
  },
];

/** @param {Kind} kind */
export const queueOf = (kind) => QUEUES.find((queue) => queue.kind === kind);

/** @param {string | null} wanted the `tab` in the address */
export const tabOf = (wanted) => (wanted === 'handled' || QUEUES.some(({ kind }) => kind === wanted) ? wanted : QUEUES[0].kind);

/**
 * One item in a few words, the same wherever it is named.
 * @param {ExceptionItem} item
 * @returns {string} e.g. "SO-5004, line 2", "Row 3 of aravali_2026-12-04.csv", "PO-7002, line 1"
 */
export function nameOf(item) {
  switch (item.kind) {
    case 'unmatched-shipment':
    case 'duplicate':
      return `Row ${item.rowNumber} of ${item.fileName}`;
    case 'outstanding-po-line':
      return `${item.poNumber}, line ${item.poLine}`;
    default:
      return `${item.soNumber}, line ${item.soLine}`;
  }
}

/**
 * A quantity with its unit.
 * @param {number} qty
 * @param {string} unit
 */
export const quantity = (qty, unit) => `${qty} ${unit}`;

/**
 * The approval form, filled in for an unapproved substitute.
 * @param {ExceptionItem} item
 */
export const approvalLink = ({ soNumber, soLine, shippedParts }) =>
  `/substitutions?${new URLSearchParams({ order: soNumber, line: String(soLine), part: shippedParts[0] ?? '' })}`;
