import { isDuplicateKey } from '../../../shared/db/isDuplicateKey.js';
import { approvalModel } from './approvalModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/ports.js').Approvals}
 */
export function createMongoApprovals(connection) {
  const Approval = approvalModel(connection);
  return {
    findBySalesOrders: async (soNumbers) =>
      Approval.find({ soNumber: { $in: soNumbers } })
        .select('-_id soNumber soLine substitutePart active')
        .lean(),
    async list({ page, pageSize }) {
      const [records, total] = await Promise.all([
        // Ids grow with time, so the last one recorded comes first.
        Approval.find()
          .sort({ _id: -1 })
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .lean(),
        Approval.countDocuments(),
      ]);
      return { items: records.map(toStoredApproval), total };
    },
    async findById(id, session) {
      const record = await Approval.findById(id).session(session).lean();
      return record && toStoredApproval(record);
    },
    async insert(approval, session) {
      try {
        const [record] = await Approval.create([approval], { session });
        return toStoredApproval(record.toObject());
      } catch (error) {
        if (isDuplicateKey(error)) {
          return null;
        }
        throw error;
      }
    },
    async deactivate(id, session) {
      await Approval.updateOne({ _id: id }, { active: false }, { session });
    },
  };
}

/**
 * @param {Omit<import('../application/ports.js').SubstitutionApproval, 'recordedBy'> & {
 *   _id: import('mongoose').Types.ObjectId,
 *   recordedBy: import('mongoose').Types.ObjectId
 * }} record
 * @returns {import('../application/ports.js').StoredApproval}
 */
const toStoredApproval = ({
  _id,
  soNumber,
  soLine,
  orderedPart,
  substitutePart,
  approvedBy,
  approvedOn,
  recordedBy,
  sourceNote,
  active,
}) => ({
  id: _id.toString(),
  soNumber,
  soLine,
  orderedPart,
  substitutePart,
  approvedBy,
  approvedOn,
  recordedBy: recordedBy.toString(),
  sourceNote,
  active,
});
