import { Skeleton } from '@mantine/core';
import classes from './AmountBand.module.css';

/**
 * The top of a page about money: one leading amount, and a ruled list beside it.
 * @param {{ label: string, children: import('react').ReactNode }} props
 */
export const AmountBand = ({ label, children }) => (
  <section aria-label={label} className={classes.band}>
    {children}
  </section>
);

/** Words and amounts, one pair a line. @param {{ children: import('react').ReactNode }} props `RuledRow`s */
export const RuledList = ({ children }) => <dl className={classes.list}>{children}</dl>;

/**
 * @param {{
 *   label: string,
 *   note?: string,
 *   kind?: 'total' | 'sum' | 'warning' | 'apart',
 *   children?: import('react').ReactNode,
 * }} props `children` is the amount
 */
export const RuledRow = ({ label, note, kind, children }) => (
  <div className={classes.row} data-kind={kind}>
    <dt>
      {label} {note && <span className={classes.note}>{note}</span>}
    </dt>
    <dd>{children}</dd>
  </div>
);

/** @param {{ rows: number }} props */
export const RuledListSkeleton = ({ rows }) => (
  <div className={classes.list} aria-hidden>
    {Array.from({ length: rows }, (_, row) => (
      <div key={row} className={classes.row}>
        <Skeleton width="55%" height="1.48em" />
        <Skeleton width="25%" height="1.48em" />
      </div>
    ))}
  </div>
);
