import { ChequeAmount, PlainAmount } from '../../shared/components/ChequeAmount.jsx';
import { formatDate } from '../../shared/format.js';
import classes from './SpreadsheetCheck.module.css';

/** @param {{ check: import('../../shared/queries.js').SpreadsheetCheckView }} props */
export const BothTotals = ({ check }) => (
  <section aria-labelledby="both-totals">
    <p id="both-totals" className={classes.day}>
      Both totals as of {formatDate(check.asOf)}
    </p>
    <div className={classes.halves}>
      <PlainAmount label="The old spreadsheet" paise={check.sheetPaise} />
      <ChequeAmount label="Billwise" paise={check.billwisePaise} />
    </div>
  </section>
);
