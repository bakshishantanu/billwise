/**
 * @typedef {object} Customer
 * @property {string} code
 * @property {string} name
 * @property {{ name: string, email: string } | null} billingContact
 * @property {string} billingNotes
 * @property {BillingPolicy} policy
 */

/** @typedef {{ allowPartialInvoices: boolean, paymentTermsDays: number }} BillingPolicy */

/**
 * Port: where customers are kept.
 * @typedef {object} Customers
 * @property {(codes: string[]) => Promise<Customer[]>} findByCodes
 * @property {(page: { page: number, pageSize: number }) => Promise<{ items: Customer[], total: number }>} list by name
 * @property {(code: string, session?: Session) => Promise<Customer | null>} findByCode
 * @property {(code: string, policy: BillingPolicy, session: Session) => Promise<void>} setPolicy
 */

/** @typedef {import('mongoose').ClientSession} Session passed through to the adapter, never used by a use case */

/**
 * Lets other modules look up a set of customers; the result is keyed by code.
 * @param {{ customers: Pick<Customers, 'findByCodes'> }} ports
 */
export function createFindCustomers({ customers }) {
  return async (/** @type {string[]} */ codes) => {
    const found = await customers.findByCodes(codes);
    return new Map(found.map((customer) => [customer.code, customer]));
  };
}
