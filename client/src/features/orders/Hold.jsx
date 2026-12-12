import { formatCount, formatMoney } from '../../shared/format.js';
import { HOLD_LABELS, ROLE_LABELS } from '../../shared/labels.js';
import classes from './Hold.module.css';

/**
 * Goods that shipped but can't be invoiced: how much, why in the server's words,
 * and who has to do something about it.
 * @param {{ hold: import('../../shared/queries.js').OrderView['lines'][number]['holds'][number] }} props
 */
export function Hold({ hold }) {
  const label = HOLD_LABELS[hold.code];
  return (
    <div role="group" aria-label={`Held: ${label.toLowerCase()}`} className={classes.hold}>
      <div className={classes.head}>
        <strong>{label}</strong>
        <span>
          {formatCount(hold.qty)} {hold.unit} held, {hold.amountPaise === null ? 'value not known' : formatMoney(hold.amountPaise)}
        </span>
        <span className={classes.owner}>
          Next to act: <strong>{ROLE_LABELS[hold.owner]}</strong>
        </span>
      </div>
      <p className={classes.why}>{hold.explanation}</p>
    </div>
  );
}
