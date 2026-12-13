import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadSeed } from '../../seed/loadSeed.js';
import { startSeededApp } from '../support/seededApp.js';
import { startTestApp } from '../support/testApp.js';

describe('loading the seed data', () => {
  /** @type {Awaited<ReturnType<typeof startSeededApp>>} */
  let api;

  beforeAll(async () => {
    api = await startSeededApp('load-seed');
  });
  afterAll(() => api.connection.close());

  it.each([
    ['vikram', 'owner'],
    ['neha', 'billing'],
    ['farhan', 'purchasing'],
    ['rohan', 'sales_rep'],
    ['kavya', 'sales_rep'],
    ['sana', 'sales_rep'],
  ])('lets %s sign in as %s', async (name, role) => {
    const { user } = await api.useCases.auth.login({
      email: `${name}@meridianlab.example`,
      password: 'Billwise@2026',
    });

    expect(user.role).toBe(role);
  });

  it('gives each sales order its rep and prices in paise', async () => {
    const order = await api.useCases.orders.getSalesOrder(api.user('sana'), 'SO-5003');

    expect(order).toMatchObject({ customerCode: 'KONKAN', repId: api.user('sana').id });
    expect(order.lines).toMatchObject([
      { soLine: 1, part: 'PH-MTR', qty: 5, unitPricePaise: 1_820_000 },
      { soLine: 2, part: 'PIP-200', qty: 8, unitPricePaise: 945_050 },
    ]);
  });

  it("adds up each invoice, and keeps the order's details on it", async () => {
    const invoice = await api.connection.model('Invoice').findOne({ invoiceNumber: 'INV-1002' }).lean();
    const order = await api.useCases.orders.getSalesOrder(api.user('neha'), 'SO-5007');

    expect(invoice).toMatchObject({ soNumber: 'SO-5007', invoiceDate: '2026-12-05', totalPaise: 29_670_300 });
    expect(invoice.customerPo).toBe(order.customerPo);
    expect(invoice.customer).toEqual({ code: 'INDRAYANI', name: 'Indrayani Public School Board' });
    expect(invoice.lines).toMatchObject([
      { soLine: 1, part: 'SPC-UV', description: 'UV-Vis spectrophotometer', unit: 'EA', qty: 1, amountPaise: 24_000_000 },
      { soLine: 2, part: 'PIP-200', unit: 'EA', qty: 6, amountPaise: 5_670_300 },
    ]);
  });

  it('fills the other collections', async () => {
    const expected = {
      Customer: 8,
      Supplier: 2,
      UnitConversion: 2,
      SalesOrder: 11,
      PurchaseOrder: 13,
      Invoice: 2,
      SubstitutionApproval: 1,
      LegacySheet: 1,
      LegacySheetRow: 11,
      Counter: 1,
    };

    for (const [name, count] of Object.entries(expected)) {
      expect(await api.connection.model(name).countDocuments(), name).toBe(count);
    }
  });

  it('continues the invoice numbers after the seeded ones', async () => {
    expect(await api.connection.model('Counter').find().lean()).toMatchObject([{ _id: 'invoice', seq: 1002 }]);
  });

  it('imports the shipment files in file-date order, so the resent row is the duplicate', async () => {
    const { items } = await api.useCases.imports.listImportJobs({ page: 1, pageSize: 20 });
    expect(Object.fromEntries(items.map((job) => [job.fileName, job.status]))).toEqual({
      'aravali_2026-12-01.csv': 'completed',
      'vega_2026-12-02.csv': 'completed',
      'aravali_2026-12-04.csv': 'completed',
      'aravali_2026-12-07.csv': 'completed',
      'vega_2026-12-08.csv': 'completed',
    });

    const duplicates = await api.connection.model('ShipmentLine').find({ duplicateOf: { $ne: null } }).lean();
    expect(duplicates).toHaveLength(1);
    expect(duplicates[0].fileDate).toBe('2026-12-04');
  });
});

describe('a seed shipment file that fails to import', () => {
  it('stops the loading with the reason', async () => {
    const { connection, useCases } = await startTestApp('load-seed-fails');
    const { importShipmentFiles } = useCases.imports;
    const imports = {
      ...useCases.imports,
      importShipmentFiles: ({ files }) =>
        importShipmentFiles({
          files: files.map((file) => ({ ...file, fileName: file.fileName.replace('vega_2026-12-02', 'vega') })),
        }),
    };

    await expect(loadSeed({ connection, useCases: { ...useCases, imports } })).rejects.toThrow(
      /vega\.csv .*failed.*Nothing was imported/,
    );
    // The counter comes last: without it, the data counts as half-loaded.
    expect(await connection.model('Counter').countDocuments()).toBe(0);
    await connection.close();
  });
});
