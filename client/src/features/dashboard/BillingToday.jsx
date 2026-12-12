import { useQuery } from '@tanstack/react-query';
import { AmountBand, RuledList, RuledListSkeleton, RuledRow } from '../../shared/components/AmountBand.jsx';
import { ChequeAmount } from '../../shared/components/ChequeAmount.jsx';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { countOf } from '../../shared/format.js';
import { HOLD_LABELS } from '../../shared/labels.js';
import { dashboardQuery } from '../../shared/queries.js';

/** What can be invoiced now, what is held back and why, and what went out this month. */
export function BillingToday() {
  const { data, error, refetch } = useQuery(dashboardQuery());
  if (error) {
    return <LoadError error={error} onRetry={refetch} />;
  }
  return (
    <AmountBand label="Billing today">
      <ChequeAmount
        label={data ? `Ready to invoice on ${countOf(data.readyOrders, 'sales order')}` : 'Ready to invoice'}
        paise={data?.billablePaise}
      />
      {data ? <HeldList dashboard={data} /> : <RuledListSkeleton rows={5} />}
    </AmountBand>
  );
}

/** @param {{ dashboard: import('../../shared/queries.js').DashboardView }} props */
const HeldList = ({ dashboard }) => (
  <RuledList>
    <RuledRow label="Held" kind="total">
      <Money paise={dashboard.heldPaise} strong />
    </RuledRow>
    {dashboard.heldByReason.map(({ code, amountPaise, orders }) => (
      <RuledRow key={code} label={HOLD_LABELS[code]} note={countOf(orders, 'order')}>
        <Money paise={amountPaise} />
      </RuledRow>
    ))}
    {dashboard.unvaluedHolds > 0 && (
      <RuledRow label="Held goods with no known value, not in the total" kind="warning">
        {dashboard.unvaluedHolds}
      </RuledRow>
    )}
    <RuledRow label="Invoiced this month" kind="apart">
      <Money paise={dashboard.invoicedThisMonthPaise} strong />
    </RuledRow>
  </RuledList>
);
