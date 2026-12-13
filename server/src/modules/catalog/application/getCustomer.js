import { AppError } from '../../../shared/errors.js';

/**
 * Reads one customer by its code, e.g. "DECCAN"; refuses a code nobody has.
 * @param {{ customers: Pick<import('./findCustomers.js').Customers, 'findByCode'> }} ports
 */
export function createGetCustomer({ customers }) {
  /**
   * @param {string} code
   * @param {import('./findCustomers.js').Session} [session]
   * @returns {Promise<import('./findCustomers.js').Customer>}
   */
  return async (code, session) => {
    const customer = await customers.findByCode(code, session);
    if (!customer) {
      throw new AppError('NOT_FOUND', 'No customer with this code.', { status: 404 });
    }
    return customer;
  };
}
