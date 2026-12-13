import { Skeleton, UnstyledButton } from '@mantine/core';
import { Check } from 'lucide-react';
import { Money } from '../../shared/components/Money.jsx';
import { countOf } from '../../shared/format.js';
import classes from './CustomerBars.module.css';

/** One bar a customer, as long as their share of the largest amount. @param {import('./ReadyByCustomer.jsx').CustomerViewProps} props */
export function CustomerBars({ customers, chosen, onChoose }) {
  if (!customers) {
    return <BarsSkeleton />;
  }
  const largestPaise = customers[0].amountPaise;
  return (
    <ul className={classes.bars}>
      {customers.map(({ customer, amountPaise, orders }) => (
        <li key={customer.code}>
          <UnstyledButton
            className={classes.row}
            aria-pressed={customer.code === chosen}
            onClick={() => onChoose(customer.code)}
          >
            <span className={classes.name}>
              {customer.name} <span className={classes.orders}>{countOf(orders, 'order')}</span>{' '}
            </span>
            <Check className={classes.mark} size={16} aria-hidden />
            <span className={classes.track}>
              <span data-bar className={classes.bar} style={{ '--share': `${(100 * amountPaise) / largestPaise}%` }} />
            </span>
            <span className={classes.amount}>
              <Money paise={amountPaise} strong />
            </span>
          </UnstyledButton>
        </li>
      ))}
    </ul>
  );
}

const BarsSkeleton = () => (
  <div className={classes.bars} aria-hidden>
    {Array.from({ length: 7 }, (_, row) => (
      <div key={row} className={classes.row}>
        <Skeleton height="0.875rem" width="80%" />
        <span />
        <Skeleton height="0.875rem" width={`${90 - 10 * row}%`} />
        <Skeleton height="0.875rem" />
      </div>
    ))}
  </div>
);
