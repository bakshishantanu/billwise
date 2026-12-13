import { EXCEPTION_LABELS, lineOfRef } from '../../shared/exceptionItems.js';

/**
 * The exception queues as the page names them, in tab order.
 * @typedef {import('../../shared/exceptionItems.js').Kind} Kind
 * @typedef {import('../../../../server/src/modules/exceptions/domain/queues.js').Item} ExceptionItem one item, as the API answers it
 * @typedef {import('../../shared/queries.js').ExceptionsView['handled'][number]} HandledItem
 */

/** @type {Array<{ kind: Kind, label: string, empty: string, hint: string }>} */
export const QUEUES = [
  {
    kind: 'cancelled-but-shipped',
    label: EXCEPTION_LABELS['cancelled-but-shipped'],
    empty: 'Nothing shipped against a cancelled line',
    hint: 'These goods can’t be billed, so they go back to the supplier.',
  },
  {
    kind: 'unapproved-substitution',
    label: EXCEPTION_LABELS['unapproved-substitution'],
    empty: 'No unapproved substitutes',
    hint: 'Another part came than the one ordered. It is held until the customer agrees to it.',
  },
  {
    kind: 'unmatched-shipment',
    label: EXCEPTION_LABELS['unmatched-shipment'],
    empty: 'Every shipment row matches a PO line',
    hint: 'These rows name a PO or PO line that their supplier doesn’t have, so they count for no order.',
  },
  {
    kind: 'over-shipment',
    label: EXCEPTION_LABELS['over-shipment'],
    empty: 'No over-shipments',
    hint: 'More came than was ordered. Only what was ordered can be billed.',
  },
  {
    kind: 'duplicate',
    label: EXCEPTION_LABELS.duplicate,
    empty: 'No duplicate rows',
    hint: 'A supplier sent the same shipment again. The repeat is ignored.',
  },
  {
    kind: 'outstanding-po-line',
    label: EXCEPTION_LABELS['outstanding-po-line'],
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
 * An item named from its kind and refId alone, for one that is in no queue any
 * more.
 * @param {Kind} kind
 * @param {string} refId `SO:line`, `PO:line` or a row id
 * @returns {string} e.g. "SO-5011, line 1", "PO-7002, line 1", "A shipment row"
 */
export function refName(kind, refId) {
  const ref = lineOfRef(kind, refId);
  return ref ? `${ref.number}, line ${ref.line}` : 'A shipment row';
}

/**
 * A quantity with its unit.
 * @param {number} qty
 * @param {string} unit
 */
export const quantity = (qty, unit) => `${qty} ${unit}`;
