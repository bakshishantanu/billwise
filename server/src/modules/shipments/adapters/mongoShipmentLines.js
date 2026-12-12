import { Types } from 'mongoose';
import { shipmentFileModel } from './shipmentFileModel.js';
import { shipmentLineModel } from './shipmentLineModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/ports.js').ShipmentLines}
 */
export function createMongoShipmentLines(connection) {
  const ShipmentLine = shipmentLineModel(connection);
  const ShipmentFile = shipmentFileModel(connection);
  return {
    newId: () => new Types.ObjectId().toString(),
    async findCounted(supplier, session) {
      const lines = await ShipmentLine.find({ supplier, matchStatus: 'matched', duplicateOf: null })
        .select('supplier tracking poNumber poLine partShipped qty shipDate')
        .session(session)
        .lean();
      return lines.map(({ _id, ...line }) => ({ ...line, id: _id.toString() }));
    },
    async insert(fileId, lines, session) {
      await ShipmentLine.insertMany(
        lines.map(({ id, ...line }) => ({ ...line, _id: id, fileId })),
        { session },
      );
    },
    async findByPoLines(poLines) {
      if (poLines.length === 0) {
        return []; // MongoDB refuses an empty $or.
      }
      const lines = await ShipmentLine.find({
        $or: poLines.map(({ poNumber, poLine }) => ({ poNumber, poLine })),
      })
        .sort({ fileDate: 1, rowNumber: 1, _id: 1 })
        .lean();
      const fileNames = await fileNamesOf(lines);
      return lines.map((line) => ({
        id: line._id.toString(),
        fileId: line.fileId.toString(),
        fileName: fileNames.get(line.fileId.toString()) ?? '',
        fileDate: line.fileDate,
        rowNumber: line.rowNumber,
        shipmentId: line.shipmentId,
        poNumber: line.poNumber,
        poLine: line.poLine,
        partShipped: line.partShipped,
        normalisedPart: line.normalisedPart,
        qty: line.qty,
        uom: line.uom,
        shipDate: line.shipDate,
        carrier: line.carrier,
        tracking: line.tracking,
        matchStatus: line.matchStatus,
        duplicateOf: line.duplicateOf?.toString() ?? null,
      }));
    },
    async findUnmatched() {
      const lines = await ShipmentLine.find({ matchStatus: 'unmatched' }).sort({ fileDate: 1, rowNumber: 1, _id: 1 }).lean();
      const fileNames = await fileNamesOf(lines);
      return lines.map((line) => ({
        id: line._id.toString(),
        supplier: line.supplier,
        fileName: fileNames.get(line.fileId.toString()) ?? '',
        fileDate: line.fileDate,
        rowNumber: line.rowNumber,
        shipmentId: line.shipmentId,
        poNumber: line.poNumber,
        poLine: line.poLine,
        partShipped: line.partShipped,
        qty: line.qty,
        uom: line.uom,
        shipDate: line.shipDate,
        tracking: line.tracking,
      }));
    },
  };

  /**
   * @param {Array<{ fileId: import('mongoose').Types.ObjectId }>} lines
   * @returns {Promise<Map<string, string>>} file names by file id
   */
  async function fileNamesOf(lines) {
    const files = await ShipmentFile.find({ _id: { $in: lines.map((line) => line.fileId) } })
      .select('fileName')
      .lean();
    return new Map(files.map((file) => [file._id.toString(), file.fileName]));
  }
}
