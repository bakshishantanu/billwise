import { CsvError, parse } from 'csv-parse/sync';

/** @typedef {import('../domain/rowSchema.js').RowError} RowError */

/**
 * Splits a shipment CSV into its header and records, or says on which row the
 * quoting breaks. What the cells must contain is the domain's business
 * (`domain/rowSchema.js`).
 * @param {Buffer} content
 * @returns {{ header: string[], records: Array<{ rowNumber: number, values: string[] }> } | { errors: RowError[] }}
 */
export function parseShipmentCsv(content) {
  try {
    const [header, ...records] = parse(content, {
      bom: true,
      trim: true,
      skip_empty_lines: true,
      relax_column_count: true,
      info: true,
    }).map(({ record, info }) => ({
      // Blank lines are skipped but still counted, as a spreadsheet shows them.
      rowNumber: info.records + info.empty_lines,
      values: record,
    }));
    return { header: header?.values ?? [], records };
  } catch (error) {
    if (!(error instanceof CsvError)) {
      throw error;
    }
    const lastReadRow = Number(error.records) + Number(error.empty_lines);
    return {
      errors: [
        {
          rowNumber: lastReadRow + 1,
          field: 'row',
          message: 'The quotes in this row are broken, so the file cannot be read past it.',
        },
      ],
    };
  }
}
