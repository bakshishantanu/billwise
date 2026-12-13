/**
 * The ports of the shipments use cases: plain objects passed in by `app.js`.
 */

/**
 * @typedef {'queued' | 'processing' | 'completed' | 'failed'} ImportStatus
 * @typedef {import('../domain/importReport.js').ImportReport} ImportReport
 * @typedef {import('../domain/importReport.js').LineWarning} LineWarning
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

/** @typedef {import('../../orders/application/readSalesOrders.js').Viewer} Viewer */

/**
 * What the rules engine says now about the SO lines a file shipped against, by
 * SO number, then line.
 * @typedef {(viewer: Viewer, fileId: string) => Promise<LineWarning[]>} FindLineWarnings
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
 * A shipment line as stored, with the name of its shipment file.
 * @typedef {object} StoredShipmentLine
 * @property {string} id
 * @property {string} fileId
 * @property {string} fileName
 * @property {string} fileDate of its shipment file, ISO day
 * @property {number} rowNumber
 * @property {string} shipmentId
 * @property {string} poNumber
 * @property {number} poLine
 * @property {string} partShipped
 * @property {string} normalisedPart
 * @property {number} qty
 * @property {string} uom
 * @property {string} shipDate
 * @property {string} carrier
 * @property {string} tracking
 * @property {'matched' | 'unmatched'} matchStatus
 * @property {string | null} duplicateOf id of the line this one repeats
 */

/**
 * @typedef {object} ShipmentLines
 * @property {() => string} newId
 * @property {(supplier: string, session: Session) => Promise<CountedLine[]>} findCounted the supplier's counted lines so far
 * @property {(fileId: string, lines: ClassifiedLine[], session: Session) => Promise<void>} insert
 * @property {(poLines: Array<{ poNumber: string, poLine: number }>) => Promise<StoredShipmentLine[]>} findByPoLines
 *   duplicates included, by file date, then row
 * @property {() => Promise<UnmatchedShipmentLine[]>} findUnmatched by file date, then row
 */

/**
 * A shipment line that names no known PO line of its supplier.
 * @typedef {Pick<StoredShipmentLine, 'id' | 'fileName' | 'fileDate' | 'rowNumber' | 'shipmentId' | 'poNumber'
 *   | 'poLine' | 'partShipped' | 'qty' | 'uom' | 'shipDate' | 'tracking'> & { supplier: string }} UnmatchedShipmentLine
 */

/**
 * Splits a file into header and records; `errors` when it can't be read at all.
 * @typedef {(content: Buffer) =>
 *   import('../domain/rowSchema.js').ParsedFile | { errors: import('../domain/rowSchema.js').RowError[] }} ParseFile
 */

export {};
