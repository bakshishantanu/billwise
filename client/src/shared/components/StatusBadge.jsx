import { LINE_STATUS_LABELS, ORDER_STATUS_LABELS } from '../labels.js';
import classes from './StatusBadge.module.css';

const STATUS_LABELS = { ...LINE_STATUS_LABELS, ...ORDER_STATUS_LABELS };

/**
 * The status of an order or a line: a small mark with its own shape, and words.
 * @param {{
 *   code: import('../labels.js').RepStatusCode | import('../labels.js').LineStatus,
 *   label?: string,
 * }} props `label` when there is room for the server's full phrase
 */
export const StatusBadge = ({ code, label = STATUS_LABELS[code] }) => (
  <span className={classes.status}>
    <span className={classes.mark} data-code={code} aria-hidden />
    {label}
  </span>
);
