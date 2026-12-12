import { TriangleAlert } from 'lucide-react';
import { HOLD_LABELS, WARNING_LABELS } from '../labels.js';
import classes from './Chip.module.css';

/** Why goods are held, in two or three words. @param {{ code: import('../labels.js').HoldCode }} props */
export const ReasonChip = ({ code }) => (
  <span className={classes.chip} data-kind="hold">
    {HOLD_LABELS[code]}
  </span>
);

/** A fact that changes nothing, e.g. a row that isn't counted. @param {{ children: import('react').ReactNode }} props */
export const QuietChip = ({ children }) => (
  <span className={classes.chip} data-kind="quiet">
    {children}
  </span>
);

/** @param {{ warning: import('../../../../server/src/modules/billing/domain/types.js').Warning }} props */
export const WarningChip = ({ warning }) => (
  <span className={classes.chip} data-kind="warning" title={warning.explanation}>
    <TriangleAlert size={14} aria-hidden />
    {WARNING_LABELS[warning.code]}
  </span>
);
