import { ORDER_STATUS_LABELS } from '../labels.js';
import classes from './StatusBadge.module.css';

/**
 * An order's status: a small mark with its own shape, and words.
 * @param {{ code: import('../labels.js').RepStatusCode, label?: string }} props `label` is the server's full phrase, when there is room for it
 */
export const StatusBadge = ({ code, label = ORDER_STATUS_LABELS[code] }) => (
  <span className={classes.status}>
    <span className={classes.mark} data-code={code} aria-hidden />
    {label}
  </span>
);
