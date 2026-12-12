import { formatMoney } from '../format.js';
import classes from './Money.module.css';

/**
 * An amount in a table or list. Zero steps back, so the amounts that matter
 * stand out.
 * @param {{ paise: number, strong?: boolean }} props `strong` for money that can be invoiced
 */
export const Money = ({ paise, strong = false }) => (
  <span className={classes.money} data-zero={paise === 0 || undefined} data-strong={strong || undefined}>
    {formatMoney(paise)}
  </span>
);
