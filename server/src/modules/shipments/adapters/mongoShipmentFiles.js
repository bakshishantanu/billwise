import { shipmentFileModel } from './shipmentFileModel.js';

/**
 * @param {unknown} error
 * @returns {boolean} true when a write broke a unique index
 */
const isDuplicateKey = (error) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11_000;

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/ports.js').ShipmentFiles}
 */
export function createMongoShipmentFiles(connection) {
  const ShipmentFile = shipmentFileModel(connection);
  return {
    async queue(upload) {
      const { contentHash } = upload;
      try {
        // One atomic step: take over a failed import of this content, or insert.
        // Any other file with this content makes the insert break the unique index.
        const file = await ShipmentFile.findOneAndUpdate(
          { contentHash, status: 'failed' },
          { ...upload, status: 'queued', report: null, error: null },
          { upsert: true, returnDocument: 'after', lean: true },
        );
        return { fileId: file._id.toString(), queued: true };
      } catch (error) {
        const existing = isDuplicateKey(error) ? await ShipmentFile.findOne({ contentHash }).lean() : null;
        if (!existing) {
          throw error;
        }
        return { fileId: existing._id.toString(), queued: false };
      }
    },
    async startProcessing(fileId) {
      await ShipmentFile.updateOne({ _id: fileId }, { status: 'processing' });
    },
    async complete(fileId, report, session) {
      await ShipmentFile.updateOne({ _id: fileId }, { status: 'completed', report }, { session });
    },
    async fail(fileId, error, report) {
      // Never undo a finished import: the failure may only be a lost answer to its commit.
      await ShipmentFile.updateOne(
        { _id: fileId, status: { $ne: 'completed' } },
        { status: 'failed', error, report: report ?? null },
      );
    },
    async failUnfinished(error) {
      const result = await ShipmentFile.updateMany(
        { status: { $in: ['queued', 'processing'] } },
        { status: 'failed', error },
      );
      return result.modifiedCount;
    },
    async findById(fileId) {
      const file = await ShipmentFile.findById(fileId).lean();
      return file && toImportJob(file);
    },
    async list({ page, pageSize }) {
      const [files, total] = await Promise.all([
        // The id breaks ties between files of one upload, which share a time.
        ShipmentFile.find()
          .sort({ uploadedAt: -1, _id: -1 })
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .lean(),
        ShipmentFile.countDocuments(),
      ]);
      return { items: files.map(toImportJob), total };
    },
  };
}

/**
 * @param {import('mongoose').InferRawDocType<any> & { _id: import('mongoose').Types.ObjectId }} file
 * @returns {import('../application/ports.js').ImportJob}
 */
function toImportJob(file) {
  return {
    fileId: file._id.toString(),
    fileName: file.fileName,
    supplier: file.supplier,
    fileDate: file.fileDate,
    uploadedBy: file.uploadedBy?.toString() ?? null,
    uploadedAt: file.uploadedAt,
    status: file.status,
    report: file.report,
    error: file.error,
  };
}
