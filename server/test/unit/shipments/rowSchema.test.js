import { describe, expect, it } from 'vitest';
import { validateShipmentFile } from '../../../src/modules/shipments/domain/rowSchema.js';

const HEADER = [
  'file_date',
  'supplier',
  'shipment_id',
  'ship_line',
  'po_number',
  'po_line',
  'part_shipped',
  'qty',
  'uom',
  'ship_date',
  'carrier',
  'tracking',
];

/** One valid record, by column; override single cells per test. */
const VALID_CELLS = {
  file_date: '2026-12-01',
  supplier: 'ARAVALI',
  shipment_id: 'ARV-30415',
  ship_line: '1',
  po_number: 'PO-7003',
  po_line: '10',
  part_shipped: 'MON-24',
  qty: '12',
  uom: 'EA',
  ship_date: '2026-11-30',
  carrier: 'BlueDart',
  tracking: 'AD4410287',
};

/**
 * The cells of one record, in HEADER order.
 * @param {Partial<typeof VALID_CELLS>} [overrides]
 */
const cells = (overrides = {}) => Object.values({ ...VALID_CELLS, ...overrides });

/**
 * A file as the CSV adapter hands it over: the first record sits on row 2.
 * @param {string[][]} rows
 * @param {{ fileName?: string, header?: string[] }} [options]
 */
function check(rows, { fileName = 'aravali_2026-12-01.csv', header = HEADER } = {}) {
  return validateShipmentFile({
    fileName,
    header,
    records: rows.map((values, index) => ({ rowNumber: index + 2, values })),
  });
}

describe('validateShipmentFile', () => {
  it('turns a valid record into a shipment line, counting the header as row 1', () => {
    expect(check([cells()])).toEqual({
      supplier: 'ARAVALI',
      fileDate: '2026-12-01',
      lines: [
        {
          rowNumber: 2,
          fileDate: '2026-12-01',
          supplier: 'ARAVALI',
          shipmentId: 'ARV-30415',
          shipLine: 1,
          poNumber: 'PO-7003',
          poLine: 10,
          partShipped: 'MON-24',
          qty: 12,
          uom: 'EA',
          shipDate: '2026-11-30',
          carrier: 'BlueDart',
          tracking: 'AD4410287',
        },
      ],
    });
  });

  it('rejects a file with a missing column, naming the column on row 1', () => {
    const header = HEADER.filter((column) => column !== 'tracking');

    expect(check([cells().slice(0, -1)], { header })).toEqual({
      errors: [{ rowNumber: 1, field: 'tracking', message: 'The column "tracking" is missing.' }],
    });
  });

  it('rejects a file with an extra column', () => {
    expect(check([[...cells(), 'fragile']], { header: [...HEADER, 'notes'] })).toEqual({
      errors: [{ rowNumber: 1, field: 'notes', message: 'The column "notes" is not expected.' }],
    });
  });

  it('rejects a file that repeats a column', () => {
    expect(check([[...cells(), '99']], { header: [...HEADER, 'qty'] })).toEqual({
      errors: [{ rowNumber: 1, field: 'qty', message: 'The column "qty" appears more than once.' }],
    });
  });

  it('accepts the columns in any order', () => {
    const result = check([cells().toReversed()], { header: HEADER.toReversed() });

    expect(result).toEqual(check([cells()]));
  });

  it.each(['shipments.csv', 'Aravali_2026-12-01.csv', 'aravali_2026-12-01.txt', 'aravali_20261201.csv'])(
    'rejects the file name %s',
    (fileName) => {
      expect(check([cells()], { fileName })).toEqual({
        errors: [
          {
            rowNumber: null,
            field: 'fileName',
            message: `"${fileName}" must be named <supplier>_<YYYY-MM-DD>.csv in lowercase, e.g. aravali_2026-12-11.csv.`,
          },
        ],
      });
    },
  );

  it('rejects a row whose supplier is not the one in the file name', () => {
    expect(check([cells(), cells({ supplier: 'VEGA' })])).toEqual({
      errors: [
        { rowNumber: 3, field: 'supplier', message: '"VEGA" does not match the supplier in the file name, ARAVALI.' },
      ],
    });
  });

  it('rejects a row whose file date is not the one in the file name', () => {
    expect(check([cells({ file_date: '2026-12-04' })])).toEqual({
      errors: [
        { rowNumber: 2, field: 'file_date', message: '"2026-12-04" does not match the date in the file name, 2026-12-01.' },
      ],
    });
  });

  it.each([
    'file_date',
    'supplier',
    'shipment_id',
    'ship_line',
    'po_number',
    'po_line',
    'part_shipped',
    'qty',
    'uom',
    'ship_date',
    'tracking',
  ])('rejects a row with an empty %s, with one error', (column) => {
    expect(check([cells({ [column]: '' })])).toEqual({
      errors: [{ rowNumber: 2, field: column, message: 'This field is required.' }],
    });
  });

  it('accepts a row without a carrier', () => {
    expect(check([cells({ carrier: '' })])).toMatchObject({ lines: [{ rowNumber: 2, carrier: '' }] });
  });

  it.each(['two', '1e3', '-4', '0', '12.5', '1,000'])('rejects the quantity %s', (qty) => {
    expect(check([cells({ qty })])).toEqual({
      errors: [{ rowNumber: 2, field: 'qty', message: `"${qty}" is not a positive whole number.` }],
    });
  });

  it.each(['po_line', 'ship_line'])('rejects a %s that is not a line number', (column) => {
    expect(check([cells({ [column]: 'A1' })])).toEqual({
      errors: [{ rowNumber: 2, field: column, message: '"A1" is not a positive whole number.' }],
    });
  });

  it.each(['2026-13-01', '2026-02-30', '30/11/2026', '2026-11-3'])('rejects the ship date %s', (shipDate) => {
    expect(check([cells({ ship_date: shipDate })])).toEqual({
      errors: [{ rowNumber: 2, field: 'ship_date', message: `"${shipDate}" is not a real date (YYYY-MM-DD).` }],
    });
  });

  it('rejects a file name whose date is not real', () => {
    const fileName = 'aravali_2026-02-30.csv';

    expect(check([cells({ file_date: '2026-02-30' })], { fileName })).toMatchObject({
      errors: [
        { rowNumber: null, field: 'fileName' },
        { rowNumber: 2, field: 'file_date', message: '"2026-02-30" is not a real date (YYYY-MM-DD).' },
      ],
    });
  });

  it.each([
    ['too few', cells().slice(0, -1), 11],
    ['too many', [...cells(), 'fragile'], 13],
  ])('rejects a row with %s cells, with one error', (_name, values, count) => {
    expect(check([values])).toEqual({
      errors: [{ rowNumber: 2, field: 'row', message: `The row has ${count} values; the header has 12 columns.` }],
    });
  });

  it('reports every error of every row, and no lines', () => {
    const rows = [cells({ qty: '0', uom: '' }), cells(), cells({ ship_date: 'soon' })];

    expect(check(rows)).toEqual({
      errors: [
        { rowNumber: 2, field: 'qty', message: '"0" is not a positive whole number.' },
        { rowNumber: 2, field: 'uom', message: 'This field is required.' },
        { rowNumber: 4, field: 'ship_date', message: '"soon" is not a real date (YYYY-MM-DD).' },
      ],
    });
  });
});
