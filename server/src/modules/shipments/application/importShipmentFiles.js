import { createHash } from 'node:crypto';
import { AppError } from '../../../shared/errors.js';
import { classifyShipmentLines } from '../domain/classifyShipmentLines.js';
import { importedReport, rejectedReport } from '../domain/importReport.js';
import { parseFileName, validateShipmentFile } from '../domain/rowSchema.js';

const UNEXPECTED_FAILURE =
  'The import stopped because of an unexpected problem. Nothing was imported; please upload the file again.';

const QUEUE_FULL = 'Too many files are waiting to be imported. Nothing was uploaded; please try again in a minute.';

/** @typedef {{ fileName: string, content: Buffer }} ShipmentUpload */

/**
 * @typedef {object} ImportPorts
 * @property {import('./ports.js').ShipmentFiles} files
 * @property {import('./ports.js').ShipmentLines} lines
 * @property {import('./ports.js').ParseFile} parseFile
 * @property {(code: string) => Promise<{ partPrefix: string } | null>} findSupplier
 * @property {(supplier: string, poNumbers: string[]) =>
 *   Promise<(poNumber: string, poLine: number) => boolean>} findPoLines
 * @property {import('../../audit/application/recordAuditEvent.js').RecordAuditEvent} recordAuditEvent
 * @property {(work: (session: import('./ports.js').Session) => Promise<void>) => Promise<void>} inTransaction
 * @property {{ reserve: (count: number) => import('./serialQueue.js').Places | null }} queue
 * @property {import('../../../shared/clock.js').Clock} clock
 * @property {import('../../../shared/logger.js').Logger} logger
 */

/**
 * Imports suppliers' shipment files (design §7.3). The call only records the
 * files and queues the work; the import itself runs in the background, one file
 * at a time, and ends as `completed` or `failed` with a report.
 * @param {ImportPorts} ports
 */
export function createImportShipmentFiles({
  files,
  lines,
  parseFile,
  findSupplier,
  findPoLines,
  recordAuditEvent,
  inTransaction,
  queue,
  clock,
  logger,
}) {
  /**
   * Every check that can reject the file, before any line is written.
   * @param {string} fileName
   * @param {Buffer} content
   * @returns {Promise<
   *   { rejected: import('./ports.js').ImportReport } |
   *   { supplier: string, fileDate: string, partPrefix: string, lines: import('../domain/rowSchema.js').ShipmentFileLine[] }
   * >}
   */
  async function checkFile(fileName, content) {
    const parsed = parseFile(content);
    if ('errors' in parsed) {
      return { rejected: rejectedReport(0, parsed.errors) };
    }
    const rowsRead = parsed.records.length;
    const checked = validateShipmentFile({ fileName, ...parsed });
    if ('errors' in checked) {
      return { rejected: rejectedReport(rowsRead, checked.errors) };
    }
    const supplier = await findSupplier(checked.supplier);
    if (!supplier) {
      const message = `There is no supplier with the code ${checked.supplier}.`;
      return { rejected: rejectedReport(rowsRead, [{ rowNumber: null, field: 'fileName', message }]) };
    }
    return { ...checked, partPrefix: supplier.partPrefix };
  }

  /**
   * @param {string} fileId
   * @param {string} fileName
   * @param {Buffer} content
   * @param {string | null} uploadedBy
   */
  async function runImport(fileId, fileName, content, uploadedBy) {
    await files.startProcessing(fileId);
    const checked = await checkFile(fileName, content);
    if ('rejected' in checked) {
      const { length } = checked.rejected.errors;
      const count = length === 1 ? '1 error' : `${length} errors`;
      await files.fail(fileId, `Nothing was imported: the file has ${count}.`, checked.rejected);
      return;
    }
    const { supplier, fileDate, partPrefix } = checked;
    const poNumbers = checked.lines.map((line) => line.poNumber);
    const isKnownPoLine = await findPoLines(supplier, poNumbers);
    const newLines = checked.lines.map((line) => ({ ...line, id: lines.newId() }));
    await inTransaction(async (session) => {
      const previous = await lines.findCounted(supplier, session);
      const classified = classifyShipmentLines({ fileDate, partPrefix, lines: newLines, previous, isKnownPoLine });
      await lines.insert(fileId, classified, session);
      // Unknown units, part mismatches and over-shipments are engine results, added on read by billing (ADR-0006).
      const report = importedReport(classified);
      await files.complete(fileId, report, session);
      // A script loads the demo files: nobody did that, so there is nothing to log.
      if (uploadedBy !== null) {
        await recordAuditEvent(importCompleted({ uploadedBy, fileName, supplier, fileDate, report }), session);
      }
    });
  }

  /**
   * Records one file and queues its import, unless it was imported before.
   * @param {ShipmentUpload} upload
   * @param {string | null} uploadedBy
   * @param {import('./serialQueue.js').Places} places
   * @returns {Promise<{ fileName: string, fileId: string, status: 'queued' | 'already_imported' }>}
   */
  async function queueFile({ fileName, content }, uploadedBy, places) {
    const named = parseFileName(fileName);
    const { fileId, queued } = await files.queue({
      fileName,
      supplier: named?.supplier ?? null,
      fileDate: named?.fileDate ?? null,
      contentHash: createHash('sha256').update(content).digest('hex'),
      uploadedBy,
      uploadedAt: clock.now(),
    });
    if (!queued) {
      return { fileName, fileId, status: 'already_imported' };
    }
    places.enqueue(async () => {
      try {
        await runImport(fileId, fileName, content, uploadedBy);
      } catch (error) {
        logger.error({ err: error, fileId, fileName }, 'Shipment file import failed');
        await files.fail(fileId, UNEXPECTED_FAILURE);
      }
    });
    return { fileName, fileId, status: 'queued' };
  }

  /**
   * @param {{ files: ShipmentUpload[], uploadedBy?: string | null }} upload queued in this order
   */
  return async function importShipmentFiles({ files: uploads, uploadedBy = null }) {
    // Before anything is recorded: a file left as `queued` without a job could never be uploaded again.
    const places = queue.reserve(uploads.length);
    if (!places) {
      throw new AppError('IMPORT_QUEUE_FULL', QUEUE_FULL, { status: 503 });
    }
    try {
      const results = [];
      for (const upload of uploads) {
        results.push(await queueFile(upload, uploadedBy, places));
      }
      return results;
    } finally {
      places.release();
    }
  };
}

/**
 * The audit event of an import: its counts, not the whole report.
 * @param {{ uploadedBy: string, fileName: string, supplier: string, fileDate: string, report: import('./ports.js').ImportReport }} done
 * @returns {import('../../audit/application/ports.js').AuditEvent}
 */
const importCompleted = ({ uploadedBy, fileName, supplier, fileDate, report: { rowsRead, counted, duplicatesIgnored } }) => ({
  actorId: uploadedBy,
  action: 'import.completed',
  entity: 'import',
  entityId: fileName,
  before: null,
  after: { supplier, fileDate, rowsRead, counted, duplicatesIgnored: duplicatesIgnored.length },
});
