import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMongoAuditEvents } from '../../src/modules/audit/adapters/mongoAuditEvents.js';
import { createRecordAuditEvent } from '../../src/modules/audit/application/recordAuditEvent.js';
import { createFindPoLines } from '../../src/modules/orders/application/findPoLines.js';
import { createMongoPurchaseOrders } from '../../src/modules/orders/adapters/mongoPurchaseOrders.js';
import { parseShipmentCsv } from '../../src/modules/shipments/adapters/csvShipmentFile.js';
import { createMongoShipmentFiles } from '../../src/modules/shipments/adapters/mongoShipmentFiles.js';
import { createMongoShipmentLines } from '../../src/modules/shipments/adapters/mongoShipmentLines.js';
import { createImportShipmentFiles } from '../../src/modules/shipments/application/importShipmentFiles.js';
import { createSerialQueue } from '../../src/modules/shipments/application/serialQueue.js';
import { fixedClock } from '../../src/shared/clock.js';
import { withTransaction } from '../../src/shared/db/withTransaction.js';
import { NOW, startImportApp } from '../support/importHarness.js';
import { USER_IDS } from '../support/testApp.js';
import { silentLogger } from '../support/testEnv.js';

const HEADER = 'file_date,supplier,shipment_id,ship_line,po_number,po_line,part_shipped,qty,uom,ship_date,carrier,tracking';

describe('imports that fail', () => {
  /** @type {Awaited<ReturnType<typeof startImportApp>>} */
  let api;

  beforeAll(async () => {
    api = await startImportApp('import-failures');
  });
  beforeEach(() => api.reset());
  afterAll(() => api.connection.close());

  /**
   * Imports text straight through the use case and returns the finished job.
   * @param {string} fileName
   * @param {string} text
   */
  async function importText(fileName, text) {
    const { imports } = api.useCases;
    const [{ fileId }] = await imports.importShipmentFiles({ files: [{ fileName, content: Buffer.from(text) }] });
    await imports.waitForImports();
    return imports.getImportJob(fileId);
  }

  const VALID = `${HEADER}\n2026-12-02,VEGA,S1,1,PO-7005,1,CEN-MINI,4,EA,2026-12-01,Gati,T1\n`;

  const auditEvents = () => api.connection.model('AuditEvent').find().lean();

  const VALID_UPLOAD = {
    files: [{ fileName: 'vega_2026-12-02.csv', content: Buffer.from(VALID) }],
    uploadedBy: USER_IDS.billing,
  };

  /**
   * The import on a queue of its own, through the real adapters except for the given ports.
   * @param {(real: import('../../src/modules/shipments/application/importShipmentFiles.js').ImportPorts) =>
   *   Partial<import('../../src/modules/shipments/application/importShipmentFiles.js').ImportPorts>} [replace]
   */
  function importsWith(replace = () => ({})) {
    const { connection } = api;
    const queue = createSerialQueue({ capacity: 1, onError: () => {} });
    const real = {
      files: createMongoShipmentFiles(connection),
      lines: createMongoShipmentLines(connection),
      parseFile: parseShipmentCsv,
      findSupplier: async () => ({ partPrefix: 'VG-' }),
      findPoLines: createFindPoLines({ purchaseOrders: createMongoPurchaseOrders(connection) }),
      inTransaction: (/** @type {(session: import('mongoose').ClientSession) => Promise<void>} */ work) =>
        withTransaction(connection, work),
      recordAuditEvent: createRecordAuditEvent({ auditEvents: createMongoAuditEvents(connection), clock: fixedClock(NOW) }),
      queue,
      clock: fixedClock(NOW),
      logger: silentLogger(),
    };
    return { importShipmentFiles: createImportShipmentFiles({ ...real, ...replace(real) }), queue, files: real.files };
  }

  /** Imports a valid file and returns the finished job. @param {Parameters<typeof importsWith>[0]} replace */
  async function importWith(replace) {
    const { importShipmentFiles, queue, files } = importsWith(replace);
    const [{ fileId }] = await importShipmentFiles(VALID_UPLOAD);
    await queue.idle();
    return files.findById(fileId);
  }

  it('reports broken quoting as a row error', async () => {
    const job = await importText(
      'vega_2026-12-02.csv',
      `${HEADER}\n2026-12-02,VEGA,S1,1,PO-7005,1,"CEN-MINI,4,EA,2026-12-01,Gati,T1\n`,
    );

    expect(job).toMatchObject({ status: 'failed', report: { errors: [{ rowNumber: 2, field: 'row' }] } });
  });

  it('rejects a file from a supplier Billwise does not know', async () => {
    const job = await importText(
      'acme_2026-12-02.csv',
      `${HEADER}\n2026-12-02,ACME,S1,1,PO-7005,1,CEN-MINI,4,EA,2026-12-01,Gati,T1\n`,
    );

    expect(job).toMatchObject({
      status: 'failed',
      report: {
        rowsRead: 1,
        errors: [{ rowNumber: null, field: 'fileName', message: 'There is no supplier with the code ACME.' }],
      },
    });
  });

  it('imports the same content again after it failed, under the same file id', async () => {
    const misnamed = await importText('shipments.csv', VALID);

    const retried = await importText('vega_2026-12-02.csv', VALID);

    expect(misnamed).toMatchObject({ status: 'failed', supplier: null });
    expect(retried).toMatchObject({
      fileId: misnamed?.fileId,
      fileName: 'vega_2026-12-02.csv',
      supplier: 'VEGA',
      status: 'completed',
      report: { counted: 1 },
      error: null,
    });
  });

  it('keeps no lines and marks the file failed when the database fails after the lines are written', async () => {
    let linesInserted = false;
    const job = await importWith(({ files, lines }) => ({
      lines: {
        ...lines,
        insert: async (...args) => {
          await lines.insert(...args);
          linesInserted = true;
        },
      },
      files: {
        ...files,
        complete: async () => {
          throw new Error('connection to 10.0.0.7 lost');
        },
      },
    }));

    expect(linesInserted).toBe(true);
    expect(job).toMatchObject({
      status: 'failed',
      error: 'The import stopped because of an unexpected problem. Nothing was imported; please upload the file again.',
      report: null,
    });
    expect(await api.shipmentLines()).toEqual([]);
    expect(await auditEvents()).toEqual([]);
  });

  it('keeps no lines and marks the file failed when the audit event cannot be written', async () => {
    const recordAuditEvent = vi.fn().mockRejectedValue(new Error('connection to 10.0.0.7 lost'));

    const job = await importWith(() => ({ recordAuditEvent }));

    expect(recordAuditEvent).toHaveBeenCalledOnce();
    expect(job).toMatchObject({ status: 'failed', report: null });
    expect(await api.shipmentLines()).toEqual([]);
  });

  it('leaves a committed import completed even when the commit answer is lost', async () => {
    const job = await importWith(({ inTransaction }) => ({
      inTransaction: async (work) => {
        await inTransaction(work);
        throw new Error('no answer to the commit');
      },
    }));

    expect(job).toMatchObject({ status: 'completed', report: { counted: 1 }, error: null });
    expect(await api.shipmentLines()).toHaveLength(1);
    expect(await auditEvents()).toHaveLength(1);
  });

  it('refuses an upload the queue has no room for, storing nothing, and takes it once there is room', async () => {
    const { importShipmentFiles, queue } = importsWith();
    const others = queue.reserve(1);

    await expect(importShipmentFiles(VALID_UPLOAD)).rejects.toMatchObject({
      code: 'IMPORT_QUEUE_FULL',
      status: 503,
      message: 'Too many files are waiting to be imported. Nothing was uploaded; please try again in a minute.',
    });
    expect(await api.connection.model('ShipmentFile').countDocuments()).toBe(0);

    others?.release();
    expect(await importShipmentFiles(VALID_UPLOAD)).toMatchObject([{ status: 'queued' }]);
    await queue.idle();
  });

  it('gives back the place of a file that was imported before', async () => {
    const { importShipmentFiles, queue } = importsWith();
    await importShipmentFiles(VALID_UPLOAD);
    await queue.idle();

    expect(await importShipmentFiles(VALID_UPLOAD)).toMatchObject([{ status: 'already_imported' }]);

    expect(queue.reserve(1)).not.toBeNull();
  });

  it('gives back the place of a file that could not be recorded', async () => {
    const lost = new Error('connection to 10.0.0.7 lost');
    const { importShipmentFiles, queue } = importsWith(({ files }) => ({
      files: { ...files, queue: vi.fn().mockRejectedValue(lost) },
    }));

    await expect(importShipmentFiles(VALID_UPLOAD)).rejects.toThrow(lost);

    expect(queue.reserve(1)).not.toBeNull();
  });

  it('fails the jobs a restart left queued or processing, and no others', async () => {
    const files = createMongoShipmentFiles(api.connection);
    /** @param {string} contentHash */
    const queued = async (contentHash) => {
      const upload = { fileName: 'vega_2026-12-02.csv', supplier: 'VEGA', fileDate: '2026-12-02', uploadedBy: null };
      const { fileId } = await files.queue({ ...upload, contentHash, uploadedAt: new Date(NOW) });
      return fileId;
    };
    const finished = await importText('vega_2026-12-02.csv', VALID);
    const waiting = await queued('waiting');
    const halfway = await queued('halfway');
    await files.startProcessing(halfway);

    const count = await api.useCases.imports.failStuckImports();

    expect(count).toBe(2);
    for (const fileId of [waiting, halfway]) {
      expect(await files.findById(fileId)).toMatchObject({
        status: 'failed',
        error: 'server restarted, please re-upload',
      });
    }
    expect(await files.findById(finished?.fileId ?? '')).toEqual(finished);
  });
});
