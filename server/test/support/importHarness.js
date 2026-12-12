import path from 'node:path';
import request from 'supertest';
import { createApp, wireUseCases } from '../../src/app.js';
import { parsePaise } from '../../src/modules/billing/domain/money.js';
import { fixedClock } from '../../src/shared/clock.js';
import { connectDb, prepareCollections } from '../../src/shared/db/connection.js';
import { DATA_DIR, SEED_DIR, readCsv, readJson } from './seedScenario.js';
import { memoryDbUri, silentLogger, testConfig } from './testEnv.js';

export const NOW = '2026-12-12T09:00:00.000Z';

/** @param {string} name e.g. "seed/aravali_2026-12-01.csv" */
export const dataFile = (name) => path.join(DATA_DIR, name);

/**
 * The real app on a database of its own.
 * @param {string} dbName
 */
export async function startImportApp(dbName) {
  const connection = await connectDb(memoryDbUri(dbName));
  const logger = silentLogger();
  const useCases = wireUseCases({ connection, logger, clock: fixedClock(NOW) });
  await prepareCollections(connection);
  const app = createApp({ config: testConfig(), logger, isDbUp: async () => true, useCases });

  return {
    app,
    connection,
    useCases,
    shipmentLines: () => connection.model('ShipmentLine').find().sort({ fileDate: 1, rowNumber: 1 }).lean(),

    /** Empties the database, then loads the seed suppliers and purchase orders. */
    async reset() {
      await Promise.all(Object.values(connection.models).map((model) => model.deleteMany({})));
      await connection.model('Supplier').insertMany(readJson('suppliers.json'));
      await connection.model('PurchaseOrder').insertMany(seedPurchaseOrders());
    },

    /**
     * Uploads files in one request and waits for their imports to finish.
     * @param {string[]} names files under data/
     */
    async upload(...names) {
      const post = request(app).post('/api/imports');
      for (const name of names) {
        post.attach('files', dataFile(name));
      }
      const res = await post;
      await useCases.imports.waitForImports();
      return res;
    },

    /** @param {string} fileId */
    async job(fileId) {
      const res = await request(app).get(`/api/imports/${fileId}`);
      return res.body;
    },
  };
}

function seedPurchaseOrders() {
  const rows = readCsv(path.join(SEED_DIR, 'purchase-orders.csv'));
  return [...Map.groupBy(rows, (row) => row.po_number)].map(([poNumber, lines]) => ({
    poNumber,
    supplier: lines[0]?.supplier,
    lines: lines.map((line) => ({
      poLine: Number(line.po_line),
      soNumber: line.so_number,
      soLine: Number(line.so_line),
      supplierPart: line.supplier_part,
      part: line.part,
      qty: Number(line.qty),
      uom: line.uom,
      unitCostPaise: parsePaise(line.unit_cost),
    })),
  }));
}
