import { Fact, Facts } from '../../shared/components/Facts.jsx';
import { countOf } from '../../shared/format.js';
import { partialInvoicesLabel } from '../../shared/labels.js';

/** The customer's reference, who to talk to, and how the customer wants to be billed. @param {{ order: import('../../shared/queries.js').OrderView }} props */
export function OrderFacts({ order }) {
  const { billingContact, policy } = order.customer;
  return (
    <section aria-label="About this order">
      <Facts>
        <Fact label="Customer PO">{order.customerPo}</Fact>
        <Fact label="Sales rep">{order.rep.name}</Fact>
        <Fact label="Billing contact" second={billingContact?.email}>
          {billingContact?.name ?? 'None on file'}
        </Fact>
        <Fact label="Partial invoices">{partialInvoicesLabel(policy)}</Fact>
        <Fact label="Payment due in">{countOf(policy.paymentTermsDays, 'day')}</Fact>
      </Facts>
    </section>
  );
}
