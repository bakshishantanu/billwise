import { legacySheetModel, legacySheetRowModel } from './legacySheetModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/ports.js').ReadLegacySheet}
 */
export function createReadLegacySheet(connection) {
  const LegacySheet = legacySheetModel(connection);
  const LegacySheetRow = legacySheetRowModel(connection);
  return async () => {
    const [sheet, rows] = await Promise.all([
      LegacySheet.findById('sheet').lean(),
      LegacySheetRow.find().select('-_id soNumber billablePaise note').lean(),
    ]);
    if (!sheet) {
      throw new Error('The legacy sheet is missing. Load the seed data again.');
    }
    return { asOf: sheet.asOf, rows };
  };
}
