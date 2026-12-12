import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMongoUsers } from '../../src/modules/auth/adapters/mongoUsers.js';
import { createFindUserNames } from '../../src/modules/auth/application/findUserNames.js';
import { createMongoInvoices } from '../../src/modules/billing/adapters/mongoInvoices.js';
import { createMongoCustomers } from '../../src/modules/catalog/adapters/mongoCustomers.js';
import { createMongoSuppliers } from '../../src/modules/catalog/adapters/mongoSuppliers.js';
import { createMongoUnitConversions } from '../../src/modules/catalog/adapters/mongoUnitConversions.js';
import { createFindCustomers } from '../../src/modules/catalog/application/findCustomers.js';
import { createFindSupplierNames } from '../../src/modules/catalog/application/findSupplier.js';
import { createListUnitConversions } from '../../src/modules/catalog/application/listUnitConversions.js';
import { createMongoShipmentLines } from '../../src/modules/shipments/adapters/mongoShipmentLines.js';
import { createFindShipmentLines } from '../../src/modules/shipments/application/findShipmentLines.js';
import { createMongoApprovals } from '../../src/modules/substitutions/adapters/mongoApprovals.js';
import { createFindApprovals } from '../../src/modules/substitutions/application/findApprovals.js';
import { USER_IDS, startTestApp } from '../support/testApp.js';

/**
 * @param {string} code
 * @param {{ name: string, email: string } | null} billingContact
 */
const customer = (code, billingContact) => ({
  code,
  name: `Customer ${code}`,
  billingContact,
  billingNotes: 'Call first',
  policy: { allowPartialInvoices: false, paymentTermsDays: 45 },
});

/**
 * @param {string} soNumber
 * @param {boolean} active
 */
const approval = (soNumber, active) => ({
  soNumber,
  soLine: 1,
  orderedPart: 'P-1',
  substitutePart: 'P-1B',
  approvedBy: 'Asha',
  approvedOn: '2026-11-24',
  recordedBy: USER_IDS.billing,
  sourceNote: 'By phone',
  active,
});

/**
 * @param {string} invoiceNumber
 * @param {string} soNumber
 */
const invoice = (invoiceNumber, soNumber) => ({
  invoiceNumber,
  soNumber,
  customerPo: 'C/1',
  customer: { code: 'C1', name: 'Customer C1' },
  invoiceDate: '2026-12-05',
  lines: [
    { soLine: 1, part: 'P-1', description: 'Part one', unit: 'EA', qty: 2, unitPricePaise: 150, amountPaise: 300, note: '' },
  ],
  totalPaise: 300,
});

/** Reads other modules make of each other's data: always a set at a time. */
describe('lookups', () => {
  /** @type {Awaited<ReturnType<typeof startTestApp>>} */
  let api;

  beforeAll(async () => {
    api = await startTestApp('lookups');
  });
  afterAll(() => api.connection.close());

  it('finds customers by code', async () => {
    const contact = { name: 'Asha', email: 'asha@c1.example' };
    const findCustomers = createFindCustomers({ customers: createMongoCustomers(api.connection) });
    await api.connection
      .model('Customer')
      .insertMany([customer('C1', contact), customer('C2', null), customer('C3', null)]);

    expect(await findCustomers(['C1', 'C2'])).toEqual(
      new Map([
        ['C1', customer('C1', contact)],
        ['C2', customer('C2', null)],
      ]),
    );
  });

  it('finds supplier names by code', async () => {
    const findSupplierNames = createFindSupplierNames({ suppliers: createMongoSuppliers(api.connection) });
    await api.connection.model('Supplier').insertMany([
      { code: 'VEGA', name: 'Vega Scientific' },
      { code: 'ARAVALI', name: 'Aravali Distribution' },
    ]);

    expect(await findSupplierNames(['VEGA', 'NOBODY'])).toEqual(new Map([['VEGA', 'Vega Scientific']]));
  });

  it('lists the unit conversions', async () => {
    const listUnitConversions = createListUnitConversions({
      unitConversions: createMongoUnitConversions(api.connection),
    });
    const conversions = [
      { part: 'TIP-1000', fromUnit: 'BX', toUnit: 'EA', factor: 10 },
      { part: null, fromUnit: 'DZ', toUnit: 'EA', factor: 12 },
    ];
    await api.connection.model('UnitConversion').insertMany(conversions);

    const found = await listUnitConversions();

    expect(found).toHaveLength(2);
    expect(found).toEqual(expect.arrayContaining(conversions));
  });

  it('finds the substitution approvals of sales orders, revoked ones too', async () => {
    const findApprovals = createFindApprovals({ approvals: createMongoApprovals(api.connection) });
    await api.connection
      .model('SubstitutionApproval')
      .insertMany([approval('SO-1', true), approval('SO-2', false), approval('SO-3', true)]);

    const found = await findApprovals(['SO-1', 'SO-2']);

    expect(found).toHaveLength(2);
    expect(found).toEqual(
      expect.arrayContaining([
        { soNumber: 'SO-1', soLine: 1, substitutePart: 'P-1B', active: true },
        { soNumber: 'SO-2', soLine: 1, substitutePart: 'P-1B', active: false },
      ]),
    );
  });

  it('finds the invoices of sales orders, by invoice number', async () => {
    const invoices = createMongoInvoices(api.connection);
    await api.connection
      .model('Invoice')
      .insertMany([invoice('INV-2', 'SO-1'), invoice('INV-1', 'SO-2'), invoice('INV-3', 'SO-3')]);

    expect(await invoices.findBySalesOrders(['SO-1', 'SO-2'])).toEqual([
      invoice('INV-1', 'SO-2'),
      invoice('INV-2', 'SO-1'),
    ]);
  });

  it('finds user names by id', async () => {
    const findUserNames = createFindUserNames({ users: createMongoUsers(api.connection) });
    await api.connection.model('User').insertMany([
      { _id: USER_IDS.sales_rep, name: 'Rohan', email: 'r@x.example', role: 'sales_rep', passwordHash: 'x' },
      { _id: USER_IDS.billing, name: 'Neha', email: 'n@x.example', role: 'billing', passwordHash: 'x' },
    ]);

    expect(await findUserNames([USER_IDS.sales_rep])).toEqual(new Map([[USER_IDS.sales_rep, 'Rohan']]));
  });

  describe('shipment lines', () => {
    const FILE_IDS = ['65f0000000000000000000f1', '65f0000000000000000000f2'];
    const ORIGINAL = '65f0000000000000000000c1';

    /**
     * @param {number} file 0 for the first file, 1 for the second
     * @param {number} rowNumber
     * @param {object} [overrides]
     */
    const stored = (file, rowNumber, overrides = {}) => ({
      fileId: FILE_IDS[file],
      rowNumber,
      fileDate: `2026-12-0${file + 1}`,
      supplier: 'VEGA',
      shipmentId: `S-${file + 1}`,
      shipLine: 1,
      poNumber: 'PO-1',
      poLine: 10,
      partShipped: 'VG-P-1',
      qty: 12,
      uom: 'EA',
      shipDate: '2026-11-30',
      carrier: 'BlueDart',
      tracking: 'T-1',
      dedupeKey: 'k',
      normalisedPart: 'P-1',
      matchStatus: 'matched',
      duplicateOf: null,
      duplicateWarning: false,
      ...overrides,
    });
    /** @type {ReturnType<typeof createFindShipmentLines>} */
    let findShipmentLines;

    beforeAll(async () => {
      findShipmentLines = createFindShipmentLines({ lines: createMongoShipmentLines(api.connection) });
      await api.connection.model('ShipmentFile').insertMany(
        FILE_IDS.map((_id, index) => ({
          _id,
          fileName: `vega_2026-12-0${index + 1}.csv`,
          contentHash: String(index),
          uploadedAt: new Date(),
          status: 'completed',
        })),
      );
      await api.connection.model('ShipmentLine').insertMany([
        stored(1, 3, { duplicateOf: ORIGINAL }),
        stored(1, 2, { tracking: 'T-2' }),
        stored(0, 4, { _id: ORIGINAL }),
        stored(0, 5, { poLine: 20 }),
        stored(0, 6, { poNumber: 'PO-2' }),
      ]);
    });

    it('come for exact PO lines, in file-date then row order, with their file names', async () => {
      const lines = await findShipmentLines([{ poNumber: 'PO-1', poLine: 10 }]);

      expect(lines.map((line) => [line.fileName, line.rowNumber])).toEqual([
        ['vega_2026-12-01.csv', 4],
        ['vega_2026-12-02.csv', 2],
        ['vega_2026-12-02.csv', 3],
      ]);
      expect(lines[0]).toEqual({
        id: ORIGINAL,
        fileId: FILE_IDS[0].toString(),
        fileName: 'vega_2026-12-01.csv',
        fileDate: '2026-12-01',
        rowNumber: 4,
        shipmentId: 'S-1',
        poNumber: 'PO-1',
        poLine: 10,
        partShipped: 'VG-P-1',
        normalisedPart: 'P-1',
        qty: 12,
        uom: 'EA',
        shipDate: '2026-11-30',
        carrier: 'BlueDart',
        tracking: 'T-1',
        counted: true,
        duplicateOf: null,
      });
    });

    it('say which line a duplicate repeats', async () => {
      const lines = await findShipmentLines([{ poNumber: 'PO-1', poLine: 10 }]);

      expect(lines[2]).toMatchObject({
        counted: false,
        duplicateOf: { fileName: 'vega_2026-12-01.csv', rowNumber: 4, shipmentId: 'S-1' },
      });
    });

    it('are none for no PO lines', async () => {
      expect(await findShipmentLines([])).toEqual([]);
    });
  });
});
