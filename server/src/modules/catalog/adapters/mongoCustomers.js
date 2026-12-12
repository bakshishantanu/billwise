import { customerModel } from './customerModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/findCustomers.js').Customers}
 */
export function createMongoCustomers(connection) {
  const Customer = customerModel(connection);
  return {
    findByCodes: async (codes) =>
      Customer.find({ code: { $in: codes } })
        .select('-_id code name billingContact billingNotes policy')
        .lean(),
  };
}
