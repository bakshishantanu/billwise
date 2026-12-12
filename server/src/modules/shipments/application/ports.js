/**
 * The ports of the shipments use cases: plain objects passed in by `app.js`.
 */

/**
 * @typedef {'queued' | 'processing' | 'completed' | 'failed'} ImportStatus
 * @typedef {import('../domain/importReport.js').ImportReport} ImportReport
 */

/**
 * A shipment file and how its import went.
 * @typedef {object} ImportJob
 * @property {string} fileId
 * @property {string} fileName
 * @property {string | null} supplier null when the file name is wrong
 * @property {string | null} fileDate null when the file name is wrong
 * @property {string | null} uploadedBy
 * @property {Date} uploadedAt
 * @property {ImportStatus} status
 * @property {ImportReport | null} report
 * @property {string | null} error why the import failed, in one sentence
 */

/** @typedef {Pick<ImportJob, 'fileName' | 'supplier' | 'fileDate' | 'uploadedBy' | 'uploadedAt'> & { contentHash: string }} Upload */

/** @typedef {import('mongoose').ClientSession} Session passed through to the adapters, never used by a use case */

/**
 * @typedef {object} ShipmentFiles
 * @property {(upload: Upload) => Promise<{ fileId: string, queued: boolean }>} queue
 *   stores the upload as `queued`, replacing an earlier failed import of the same
 *   content; `queued` is false when that content is already imported or on its way
 * @property {(fileId: string) => Promise<void>} startProcessing
 * @property {(fileId: string, report: ImportReport, session: Session) => Promise<void>} complete
 * @property {(fileId: string, error: string, report?: ImportReport) => Promise<void>} fail
 * @property {(error: string) => Promise<number>} failUnfinished fails every queued or processing file; returns how many
 * @property {(fileId: string) => Promise<ImportJob | null>} findById
 * @property {(page: { page: number, pageSize: number }) => Promise<{ items: ImportJob[], total: number }>} list newest first
 */

/** @typedef {import('../domain/shipmentLine.js').DedupeFields & { id: string }} CountedLine what dedupe needs of an earlier line */

/**
 * @typedef {import('../domain/rowSchema.js').ShipmentFileLine & { id: string } &
 *   import('../domain/classifyShipmentLines.js').Classification} ClassifiedLine
 */

/**
 * @typedef {object} ShipmentLines
 * @property {() => string} newId
 * @property {(supplier: string, session: Session) => Promise<CountedLine[]>} findCounted the supplier's counted lines so far
 * @property {(fileId: string, lines: ClassifiedLine[], session: Session) => Promise<void>} insert
 */

/**
 * Splits a file into header and records; `errors` when it can't be read at all.
 * @typedef {(content: Buffer) =>
 *   import('../domain/rowSchema.js').ParsedFile | { errors: import('../domain/rowSchema.js').RowError[] }} ParseFile
 */

export {};
