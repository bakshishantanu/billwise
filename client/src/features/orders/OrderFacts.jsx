import { countOf } from '../../shared/format.js';
import classes from './OrderFacts.module.css';

/** The customer's reference, who to talk to, and how the customer wants to be billed. @param {{ order: import('../../shared/queries.js').OrderView }} props */
export function OrderFacts({ order }) {
  const { billingContact, policy } = order.customer;
  return (
    <section aria-label="About this order">
      <dl className={classes.facts}>
        <Fact label="Customer PO">{order.customerPo}</Fact>
        <Fact label="Sales rep">{order.rep.name}</Fact>
        <Fact label="Billing contact">
          {billingContact ? (
            <>
              {billingContact.name}
              <span className={classes.second}>{billingContact.email}</span>
            </>
          ) : (
            'None on file'
          )}
        </Fact>
        <Fact label="Partial invoices">{policy.allowPartialInvoices ? 'Accepted' : 'Not accepted'}</Fact>
        <Fact label="Payment due in">{countOf(policy.paymentTermsDays, 'day')}</Fact>
      </dl>
    </section>
  );
}

/** @param {{ label: string, children: import('react').ReactNode }} props */
const Fact = ({ label, children }) => (
  <div>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);
