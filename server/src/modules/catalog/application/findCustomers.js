/**
 * @typedef {object} Customer
 * @property {string} code
 * @property {string} name
 * @property {{ name: string, email: string } | null} billingContact
 * @property {string} billingNotes
 * @property {{ allowPartialInvoices: boolean, paymentTermsDays: number }} policy
 */

/**
 * Port: where customers are kept.
 * @typedef {object} Customers
 * @property {(codes: string[]) => Promise<Customer[]>} findByCodes
 */

/**
 * Lets other modules look up a set of customers; the result is keyed by code.
 * @param {{ customers: Customers }} ports
 */
export function createFindCustomers({ customers }) {
  return async (/** @type {string[]} */ codes) => {
    const found = await customers.findByCodes(codes);
    return new Map(found.map((customer) => [customer.code, customer]));
  };
}
