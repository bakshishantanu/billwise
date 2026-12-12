import path from 'node:path';
import { loadSuppliersAndPurchaseOrders } from '../../seed/loadSeed.js';
import { DATA_DIR } from '../../seed/seedFiles.js';
import { startTestApp } from './testApp.js';

export { NOW } from './testApp.js';

/** @param {string} name e.g. "seed/aravali_2026-12-01.csv" */
export const dataFile = (name) => path.join(DATA_DIR, name);

/**
 * The real app on a database of its own. `upload` and `job` are signed in as billing.
 * @param {string} dbName
 */
export async function startImportApp(dbName) {
  const api = await startTestApp(dbName);

  return {
    ...api,
    shipmentLines: () => api.connection.model('ShipmentLine').find().sort({ fileDate: 1, rowNumber: 1 }).lean(),

    /** Empties the database, then loads the seed suppliers and purchase orders. */
    async reset() {
      await api.clearDatabase();
      await loadSuppliersAndPurchaseOrders(api.connection);
    },

    /**
     * Uploads files in one request and waits for their imports to finish.
     * @param {string[]} names files under data/
     */
    async upload(...names) {
      const post = api.as('billing').post('/api/imports');
      for (const name of names) {
        post.attach('files', dataFile(name));
      }
      const res = await post;
      await api.useCases.imports.waitForImports();
      return res;
    },

    /** @param {string} fileId */
    async job(fileId) {
      const res = await api.as('billing').get(`/api/imports/${fileId}`);
      return res.body;
    },
  };
}
