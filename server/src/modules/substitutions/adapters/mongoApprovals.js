import { approvalModel } from './approvalModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/findApprovals.js').Approvals}
 */
export function createMongoApprovals(connection) {
  const Approval = approvalModel(connection);
  return {
    findBySalesOrders: async (soNumbers) =>
      Approval.find({ soNumber: { $in: soNumbers } })
        .select('-_id soNumber soLine substitutePart active')
        .lean(),
  };
}
