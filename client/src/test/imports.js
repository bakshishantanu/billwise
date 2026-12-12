/** Answers of the import endpoints. */

/** @typedef {import('../shared/queries.js').ImportView} ImportView */

const REPORT = { rowsRead: 1, counted: 1, duplicatesIgnored: [], unmatched: [], duplicateWarnings: [], errors: [] };

/**
 * A file that was imported without anything to look at.
 * @param {Partial<Omit<ImportView, 'report'>> & { report?: Partial<ImportView['report']> | null }} [changes]
 * @returns {ImportView}
 */
export const importJob = ({ report, ...changes } = {}) => ({
  fileId: 'f1',
  fileName: 'vega_2026-12-11.csv',
  supplier: 'VEGA',
  fileDate: '2026-12-11',
  uploadedBy: 'u1',
  uploadedAt: '2026-12-11T12:40:00.000Z',
  status: 'completed',
  report: report === null ? null : { ...REPORT, ...report },
  error: null,
  lineWarnings: [],
  ...changes,
});

/** @param {ImportView[]} items */
export const importList = (items) => ({ items, page: 1, pageSize: 20, total: items.length });
