import { describe, expect, it } from 'vitest';
import { parseShipmentCsv } from '../../../src/modules/shipments/adapters/csvShipmentFile.js';

describe('parseShipmentCsv', () => {
  it('returns the trimmed header and cells, with the header as row 1', () => {
    const content = Buffer.from(' supplier , qty\nARAVALI, 12 \nVEGA,3\n');

    expect(parseShipmentCsv(content)).toEqual({
      header: ['supplier', 'qty'],
      records: [
        { rowNumber: 2, values: ['ARAVALI', '12'] },
        { rowNumber: 3, values: ['VEGA', '3'] },
      ],
    });
  });

  it('skips blank lines but counts them, so row numbers match the spreadsheet', () => {
    const content = Buffer.from('supplier,qty\r\n\r\nARAVALI,12\r\n  \r\nVEGA,3\r\n\r\n');

    expect(parseShipmentCsv(content)).toEqual({
      header: ['supplier', 'qty'],
      records: [
        { rowNumber: 3, values: ['ARAVALI', '12'] },
        { rowNumber: 5, values: ['VEGA', '3'] },
      ],
    });
  });

  it('ignores a UTF-8 byte order mark, even before a quoted header', () => {
    expect(parseShipmentCsv(Buffer.from('\uFEFF"supplier",qty\nVEGA,3\n')).header).toEqual(['supplier', 'qty']);
  });

  it('keeps commas and line breaks inside quoted cells, counting the record as one row', () => {
    const content = Buffer.from('supplier,carrier,qty\nVEGA,"Gati, Pune\nhub",3\nVEGA,DTDC,4\n');

    expect(parseShipmentCsv(content)).toMatchObject({
      records: [
        { rowNumber: 2, values: ['VEGA', 'Gati, Pune\nhub', '3'] },
        { rowNumber: 3, values: ['VEGA', 'DTDC', '4'] },
      ],
    });
  });

  it('hands over rows of the wrong length as they are, for the row rules to report', () => {
    expect(parseShipmentCsv(Buffer.from('supplier,qty\nVEGA\nVEGA,3,x\n'))).toMatchObject({
      records: [
        { rowNumber: 2, values: ['VEGA'] },
        { rowNumber: 3, values: ['VEGA', '3', 'x'] },
      ],
    });
  });

  it('reports broken quoting as an error on its row', () => {
    const content = Buffer.from('supplier,carrier\nVEGA,DTDC\nVEGA,"Gati\n');

    expect(parseShipmentCsv(content)).toEqual({
      errors: [
        { rowNumber: 3, field: 'row', message: 'The quotes in this row are broken, so the file cannot be read past it.' },
      ],
    });
  });
});
