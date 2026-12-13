/**
 * What an import tells the user about one shipment file (PRD §8 Flow A).
 * Row numbers count the header as row 1.
 * @typedef {object} ImportReport
 * @property {number} rowsRead
 * @property {number} counted
 * @property {Array<{ rowNumber: number, duplicateOf: string }>} duplicatesIgnored `duplicateOf` is the id of the counted line
 * @property {Array<{ rowNumber: number, poNumber: string, poLine: number }>} unmatched warning: the supplier has no such PO line
 * @property {Array<{ rowNumber: number, tracking: string }>} duplicateWarnings warning sign: shipped before the file date on a tracking number already seen
 * @property {Array<import('./rowSchema.js').RowError>} errors any error means nothing was imported
 */

/**
 * Something the rules engine says about an SO line that this file shipped
 * against. Not stored in the report: it depends on orders, approvals and later
 * files, so it is worked out on every read (ADR-0006) and stands next to it, as
 * `lineWarnings` on `GET /api/imports/:id`.
 * @typedef {object} LineWarning
 * @property {'UNKNOWN_UOM' | 'SUBSTITUTION_UNAPPROVED' | 'CANCELLED_BUT_SHIPPED' | 'OVER_SHIPPED'} code
 * @property {string} soNumber
 * @property {number} soLine
 * @property {number[]} rowNumbers this file's counted rows for the SO line
 * @property {string} explanation
 */

/**
 * The report of a file that was imported.
 * @param {Array<import('./classifyShipmentLines.js').ParsedShipmentLine & import('./classifyShipmentLines.js').Classification>} lines
 * @returns {ImportReport}
 */
export function importedReport(lines) {
  return {
    rowsRead: lines.length,
    counted: lines.filter((line) => line.counted).length,
    duplicatesIgnored: lines.flatMap(({ rowNumber, duplicateOf }) =>
      duplicateOf === null ? [] : [{ rowNumber, duplicateOf }],
    ),
    unmatched: lines
      .filter((line) => line.matchStatus === 'unmatched')
      .map(({ rowNumber, poNumber, poLine }) => ({ rowNumber, poNumber, poLine })),
    duplicateWarnings: lines
      .filter((line) => line.duplicateWarning)
      .map(({ rowNumber, tracking }) => ({ rowNumber, tracking })),
    errors: [],
  };
}

/**
 * The report of a file that was rejected: nothing was imported.
 * @param {number} rowsRead
 * @param {Array<import('./rowSchema.js').RowError>} errors
 * @returns {ImportReport}
 */
export function rejectedReport(rowsRead, errors) {
  return { rowsRead, counted: 0, duplicatesIgnored: [], unmatched: [], duplicateWarnings: [], errors };
}
