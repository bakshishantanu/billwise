import { AmountBand, RuledList, RuledRow } from '../../shared/components/AmountBand.jsx';
import { ChequeAmount } from '../../shared/components/ChequeAmount.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { countOf } from '../../shared/format.js';
import { nothingToInvoice } from './nothingToInvoice.js';
import classes from './OrderMoney.module.css';

/**
 * What can be invoiced now, or why nothing can. Only an amount that can be
 * invoiced gets the cheque lines.
 * @param {{ order: import('../../shared/queries.js').OrderView }} props
 */
export function OrderMoney({ order }) {
  const { billablePaise, heldPaise, unvaluedHolds, outstandingPaise, invoicedPaise } = order.totals;
  const reason = nothingToInvoice(order);
  return (
    <AmountBand label="Money on this order">
      {reason === null ? (
        <ChequeAmount label="Ready to invoice" paise={billablePaise} />
      ) : (
        <div className={classes.nothing}>
          <p className={classes.title}>Nothing to invoice now</p>
          <p className={classes.reason}>{reason}</p>
        </div>
      )}
      <RuledList>
        <RuledRow label="Held" kind="total">
          <Money paise={heldPaise} strong />
        </RuledRow>
        {unvaluedHolds > 0 && (
          <RuledRow label={`${countOf(unvaluedHolds, 'hold')} with no known value, not in the total`} kind="warning" />
        )}
        <RuledRow label="Outstanding" note="ordered, not yet billable">
          <Money paise={outstandingPaise} />
        </RuledRow>
        <RuledRow label="Invoiced so far">
          <Money paise={invoicedPaise} />
        </RuledRow>
      </RuledList>
    </AmountBand>
  );
}
