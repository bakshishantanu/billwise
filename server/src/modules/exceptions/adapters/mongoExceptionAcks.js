import { isDuplicateKey } from '../../../shared/db/isDuplicateKey.js';
import { exceptionAckModel } from './exceptionAckModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/ports.js').ExceptionAcks}
 */
export function createMongoExceptionAcks(connection) {
  const ExceptionAck = exceptionAckModel(connection);
  return {
    async list() {
      const records = await ExceptionAck.find().lean();
      return records.map(({ kind, refId, note, handledBy, handledAt }) => ({
        kind,
        refId,
        note,
        handledBy: handledBy.toString(),
        handledAt,
      }));
    },
    async insert(ack, session) {
      try {
        await ExceptionAck.create([ack], { session });
        return true;
      } catch (error) {
        if (isDuplicateKey(error)) {
          return false;
        }
        throw error;
      }
    },
  };
}
