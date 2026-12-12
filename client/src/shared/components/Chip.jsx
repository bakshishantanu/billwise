import { TriangleAlert } from 'lucide-react';
import { HOLD_LABELS, WARNING_LABELS } from '../labels.js';
import classes from './Chip.module.css';

/**
 * Two or three words about a row.
 * @param {{ kind: 'hold' | 'warning' | 'error' | 'quiet', children: import('react').ReactNode }} props
 *   `quiet` for a fact that changes nothing, e.g. a row that isn't counted
 */
export const Chip = ({ kind, children }) => (
  <span className={classes.chip} data-kind={kind}>
    {kind === 'warning' && <TriangleAlert size={14} aria-hidden />}
    {children}
  </span>
);

/** Why goods are held. @param {{ code: import('../labels.js').HoldCode }} props */
export const ReasonChip = ({ code }) => <Chip kind="hold">{HOLD_LABELS[code]}</Chip>;

/** What to know about an order, in short; the order's own page has the whole sentence. @param {{ code: import('../../../../server/src/modules/billing/domain/types.js').Warning['code'] }} props */
export const WarningChip = ({ code }) => <Chip kind="warning">{WARNING_LABELS[code]}</Chip>;
