import { Types } from 'mongoose';
import { shipmentLineModel } from './shipmentLineModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/ports.js').ShipmentLines}
 */
export function createMongoShipmentLines(connection) {
  const ShipmentLine = shipmentLineModel(connection);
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
  };
}
