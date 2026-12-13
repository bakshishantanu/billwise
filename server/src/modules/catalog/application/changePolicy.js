/**
 * Changes a customer's billing policy. What can be invoiced follows from the
 * next read on: no figure is stored (ADR-0006).
 * @param {{
 *   customers: Pick<import('./findCustomers.js').Customers, 'setPolicy'>,
 *   getCustomer: ReturnType<typeof import('./getCustomer.js').createGetCustomer>,
 *   recordAuditEvent: import('../../audit/application/recordAuditEvent.js').RecordAuditEvent,
 *   inTransaction: import('../../billing/application/ports.js').InTransaction
 * }} deps
 */
export function createChangePolicy({ customers, getCustomer, recordAuditEvent, inTransaction }) {
  /**
   * @param {{ id: string }} actor
   * @param {string} code
   * @param {import('./findCustomers.js').BillingPolicy} policy
   * @returns {Promise<import('./findCustomers.js').Customer>}
   */
  return (actor, code, policy) =>
    inTransaction(async (session) => {
      const customer = await getCustomer(code, session);
      const before = customer.policy;
      if (
        before.allowPartialInvoices === policy.allowPartialInvoices &&
        before.paymentTermsDays === policy.paymentTermsDays
      ) {
        return customer;
      }
      await customers.setPolicy(code, policy, session);
      await recordAuditEvent(
        {
          actorId: actor.id,
          action: 'customer.policy_changed',
          entity: 'customer',
          entityId: code,
          before,
          after: policy,
        },
        session,
      );
      return { ...customer, policy };
    });
}
