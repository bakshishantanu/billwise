import { TriangleAlert } from 'lucide-react';
import { HOLD_LABELS, WARNING_LABELS } from '../labels.js';
import classes from './Chip.module.css';

/**
 * Two or three words about a row.
 * @param {{ kind: 'hold' | 'warning' | 'error' | 'quiet', title?: string, children: import('react').ReactNode }} props
 *   `quiet` for a fact that changes nothing, e.g. a row that isn't counted
 */
export const Chip = ({ kind, title, children }) => (
  <span className={classes.chip} data-kind={kind} title={title}>
    {kind === 'warning' && <TriangleAlert size={14} aria-hidden />}
    {children}
  </span>
);

/** Why goods are held. @param {{ code: import('../labels.js').HoldCode }} props */
export const ReasonChip = ({ code }) => <Chip kind="hold">{HOLD_LABELS[code]}</Chip>;

/** @param {{ warning: import('../../../../server/src/modules/billing/domain/types.js').Warning }} props */
export const WarningChip = ({ warning }) => (
  <Chip kind="warning" title={warning.explanation}>
    {WARNING_LABELS[warning.code]}
  </Chip>
);
