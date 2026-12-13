import { customerModel } from './customerModel.js';

const FIELDS = '-_id code name billingContact billingNotes policy';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/findCustomers.js').Customers}
 */
export function createMongoCustomers(connection) {
  const Customer = customerModel(connection);
  return {
    findByCodes: async (codes) =>
      Customer.find({ code: { $in: codes } })
        .select(FIELDS)
        .lean(),
    async list({ page, pageSize }) {
      const [items, total] = await Promise.all([
        // Two customers may share a name; the code keeps their order the same on every page.
        Customer.find()
          .sort({ name: 1, code: 1 })
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .select(FIELDS)
          .lean(),
        Customer.countDocuments(),
      ]);
      return { items, total };
    },
    findByCode: async (code, session) =>
      Customer.findOne({ code })
        .select(FIELDS)
        .session(session ?? null)
        .lean(),
    async setPolicy(code, policy, session) {
      await Customer.updateOne({ code }, { policy }, { session });
    },
  };
}
