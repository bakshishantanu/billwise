import { EXCEPTION_LABELS, lineOfRef } from '../../shared/exceptionItems.js';
import { countOf, formatCount, formatMoney } from '../../shared/format.js';
import { partialInvoicesLabel } from '../../shared/labels.js';

/**
 * @typedef {import('../../shared/queries.js').AuditEvent} AuditEvent
 * @typedef {import('../../shared/queries.js').AuditAction} AuditAction
 * @typedef {string | { invoice: string } | { order: string } | { customer: string }} Part plain words, or a number that is a link
 */

/**
 * What the audit log says about each kind of change: the filter that finds it,
 * and one sentence about one such event. In the order of the filter.
 * @type {Record<AuditAction, { filter: string, sentence: (event: AuditEvent) => Part[] }>}
 */
const CHANGES = {
  'invoice.created': {
    filter: 'Invoices created',
    sentence: ({ entityId, after }) => [
      'Created invoice ',
      { invoice: entityId },
      ' for ',
      { order: after.soNumber },
      `, ${formatMoney(after.totalPaise)}`,
    ],
  },
  'substitution.recorded': {
    filter: 'Substitutes approved',
    sentence: ({ after }) => ['Approved ', ...substitute(after)],
  },
  'substitution.revoked': {
    filter: 'Approvals revoked',
    sentence: ({ after }) => ['Took back the approval of ', ...substitute(after)],
  },
  'exception.handled': {
    filter: 'Exceptions handled',
    sentence: ({ after: { kind, refId, note } }) => [
      'Marked ',
      ...exceptionItem(kind, refId),
      ` as handled (${EXCEPTION_LABELS[kind]}): ${note}`,
    ],
  },
  'customer.policy_changed': {
    filter: 'Billing policies changed',
    sentence: ({ entityId, before, after }) => [
      'Changed the billing policy of ',
      { customer: entityId },
      `: ${policyChanges(before, after).join('; ')}`,
    ],
  },
  'import.completed': {
    filter: 'Files imported',
    sentence: ({ entityId, after }) => [`Imported ${entityId}: ${importCounts(after)}`],
  },
};

/** The kinds of change to filter by. */
export const ACTION_CHOICES = Object.entries(CHANGES).map(([value, { filter }]) => ({ value, label: filter }));

/**
 * One change as a sentence, in parts, so that the numbers in it can be links.
 * @param {AuditEvent} event
 * @returns {Part[]}
 */
export const describeChange = (event) => CHANGES[event.action].sentence(event);

/** @param {{ substitutePart: string, orderedPart: string, soNumber: string, soLine: number }} approval @returns {Part[]} */
const substitute = ({ substitutePart, orderedPart, soNumber, soLine }) => [
  `${substitutePart} instead of ${orderedPart} on `,
  { order: soNumber },
  `, line ${soLine}`,
];

/**
 * @param {import('../../shared/exceptionItems.js').Kind} kind
 * @param {string} refId
 * @returns {Part[]}
 */
function exceptionItem(kind, refId) {
  const ref = lineOfRef(kind, refId);
  if (!ref) {
    return ['a shipment row'];
  }
  // A purchase order has no page to open.
  return [kind === 'outstanding-po-line' ? ref.number : { order: ref.number }, `, line ${ref.line}`];
}

/**
 * Only what is different.
 * @param {import('../../shared/queries.js').Customer['policy']} before
 * @param {import('../../shared/queries.js').Customer['policy']} after
 */
function policyChanges(before, after) {
  const changes = [];
  if (before.allowPartialInvoices !== after.allowPartialInvoices) {
    const [was, is] = [before, after].map((policy) => partialInvoicesLabel(policy).toLowerCase());
    changes.push(`partial invoices ${was} → ${is}`);
  }
  if (before.paymentTermsDays !== after.paymentTermsDays) {
    changes.push(`payment terms ${before.paymentTermsDays} → ${countOf(after.paymentTermsDays, 'day')}`);
  }
  return changes;
}

/** @param {{ rowsRead: number, counted: number, duplicatesIgnored: number }} file */
function importCounts({ rowsRead, counted, duplicatesIgnored }) {
  const rows = countOf(rowsRead, 'row');
  const counts = [counted === rowsRead ? `${rows} counted` : `${formatCount(counted)} of ${rows} counted`];
  if (duplicatesIgnored > 0) {
    counts.push(`${countOf(duplicatesIgnored, 'duplicate')} ignored`);
  }
  return counts.join(', ');
}
