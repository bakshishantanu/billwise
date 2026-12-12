import { Skeleton } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { ChequeAmount } from '../../shared/components/ChequeAmount.jsx';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { countOf } from '../../shared/format.js';
import { HOLD_LABELS } from '../../shared/labels.js';
import { dashboardQuery } from '../../shared/queries.js';
import classes from './BillingToday.module.css';

/** What can be invoiced now, what is held back and why, and what went out this month. */
export function BillingToday() {
  const { data, error, refetch } = useQuery(dashboardQuery());
  return (
    <section aria-label="Billing today" className={classes.figures}>
      {error ? (
        <div className={classes.failed}>
          <LoadError error={error} onRetry={refetch} />
        </div>
      ) : (
        <>
          <ChequeAmount
            label={data ? `Ready to invoice on ${countOf(data.readyOrders, 'sales order')}` : 'Ready to invoice'}
            paise={data?.billablePaise}
          />
          {data ? <HeldList dashboard={data} /> : <HeldSkeleton />}
        </>
      )}
    </section>
  );
}

/** @param {{ dashboard: import('../../shared/queries.js').DashboardView }} props */
const HeldList = ({ dashboard }) => (
  <dl className={classes.list}>
    <div className={classes.total}>
      <dt>Held</dt>
      <dd>
        <Money paise={dashboard.heldPaise} strong />
      </dd>
    </div>
    {dashboard.heldByReason.map(({ code, amountPaise, orders }) => (
      <div key={code}>
        <dt>
          {HOLD_LABELS[code]} <span className={classes.orders}>{countOf(orders, 'order')}</span>
        </dt>
        <dd>
          <Money paise={amountPaise} />
        </dd>
      </div>
    ))}
    {dashboard.unvaluedHolds > 0 && (
      <div className={classes.unvalued}>
        <dt>Held goods with no known value, not in the total</dt>
        <dd>{dashboard.unvaluedHolds}</dd>
      </div>
    )}
    <div className={classes.invoiced}>
      <dt>Invoiced this month</dt>
      <dd>
        <Money paise={dashboard.invoicedThisMonthPaise} strong />
      </dd>
    </div>
  </dl>
);

const HeldSkeleton = () => (
  <div className={classes.list} aria-hidden>
    {['total', 'first', 'second', 'third', 'invoiced'].map((row) => (
      <div key={row}>
        <Skeleton width="55%" height="1.45em" />
        <Skeleton width="25%" height="1.45em" />
      </div>
    ))}
  </div>
);
