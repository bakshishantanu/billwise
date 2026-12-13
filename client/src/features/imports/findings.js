import { HOLD_LABELS, LINE_WARNING_LABELS } from '../../shared/labels.js';

/** @typedef {import('../../shared/queries.js').ImportView} ImportView */

/**
 * Something in a supplier's file that someone may have to look at.
 * @typedef {object} Finding
 * @property {'error' | 'warning' | 'hold' | 'quiet'} kind
 * @property {string} label two or three words
 * @property {number[]} rows of the file; none when it is about the whole file
 * @property {string} text
 * @property {{ soNumber: string, soLine: number }} [order] the order line it is about
 */

/**
 * Everything an import has to tell besides its counts: what stopped it, then
 * rows that were not counted, then what the rules say about the order lines.
 * @param {ImportView} job
 * @returns {Finding[]}
 */
export const findingsOf = ({ report, lineWarnings }) => [
  ...(report ? [...report.errors.map(errorFinding), ...report.unmatched.map(unmatchedFinding), ...repeatFindings(report)] : []),
  ...lineWarnings.map(lineFinding),
];

/** @param {ImportView['report']['errors'][number]} error @returns {Finding} */
const errorFinding = ({ rowNumber, field, message }) => ({
  kind: 'error',
  label: `Error in ${field === 'fileName' ? 'the file name' : field}`,
  rows: rowNumber === null ? [] : [rowNumber],
  text: message,
});

/** @param {ImportView['report']['unmatched'][number]} row @returns {Finding} */
const unmatchedFinding = ({ rowNumber, poNumber, poLine }) => ({
  kind: 'warning',
  label: 'Unknown purchase order',
  rows: [rowNumber],
  text: `Billwise has no ${poNumber}, line ${poLine} for this supplier, so this row is not counted.`,
});

/**
 * A resent row is usually in both lists: it is ignored, and its tracking number
 * was seen before. It is told once.
 * @param {ImportView['report']} report
 * @returns {Finding[]}
 */
function repeatFindings({ duplicatesIgnored, duplicateWarnings }) {
  const ignored = new Set(duplicatesIgnored.map(({ rowNumber }) => rowNumber));
  const trackingOf = new Map(duplicateWarnings.map(({ rowNumber, tracking }) => [rowNumber, ` (tracking ${tracking})`]));
  return [
    ...duplicatesIgnored.map(
      /** @returns {Finding} */ ({ rowNumber }) => ({
        kind: 'quiet',
        label: 'Duplicate, ignored',
        rows: [rowNumber],
        text: `This shipment was already counted from an earlier row${trackingOf.get(rowNumber) ?? ''}.`,
      }),
    ),
    ...duplicateWarnings
      .filter(({ rowNumber }) => !ignored.has(rowNumber))
      .map(
        /** @returns {Finding} */ ({ rowNumber, tracking }) => ({
          kind: 'warning',
          label: 'Possible duplicate',
          rows: [rowNumber],
          text: `Tracking number ${tracking} was seen before. The row is counted: check that the goods were not reported twice.`,
        }),
      ),
  ];
}

/** @param {ImportView['lineWarnings'][number]} warning @returns {Finding} */
const lineFinding = ({ code, soNumber, soLine, rowNumbers, explanation }) => ({
  kind: code in HOLD_LABELS ? 'hold' : 'warning',
  label: LINE_WARNING_LABELS[code],
  rows: rowNumbers,
  text: explanation,
  order: { soNumber, soLine },
});
