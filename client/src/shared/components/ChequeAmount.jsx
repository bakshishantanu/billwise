import { Skeleton } from '@mantine/core';
import { useState } from 'react';
import { amountInWords } from '../amountInWords.js';
import { formatMoney } from '../format.js';
import motion from '../motion.module.css';
import classes from './ChequeAmount.module.css';
import { ChequeLines } from './ChequeLines.jsx';

/**
 * An amount that can be invoiced, set the way a cheque sets it: in figures and
 * in words, on fine security lines.
 * @param {{ label: import('react').ReactNode, paise: number | undefined, justMade?: boolean, children?: import('react').ReactNode }} props
 *   no `paise` while it loads; `justMade` for an amount that did not exist before; `children` go under the words
 */
export function ChequeAmount({ label, paise, justMade = false, children }) {
  // The lines are printed when the amount arrives. One that was there already comes with its lines.
  const [wasAwaited] = useState(paise === undefined);
  return (
    <div className={classes.cheque}>
      {paise !== undefined && <ChequeLines className={`${classes.lines} ${justMade || wasAwaited ? motion.printed : ''}`} />}
      <div className={classes.content}>
        <p className={classes.label}>{label}</p>
        {paise === undefined ? <AmountSkeleton /> : <Amount paise={paise} />}
        {children}
      </div>
    </div>
  );
}

/**
 * An amount nobody vouches for: the same figures and words without the lines,
 * to stand beside one that can be invoiced.
 * @param {{ label: string, paise: number }} props
 */
export const PlainAmount = ({ label, paise }) => (
  <div className={classes.plain}>
    <div className={classes.content}>
      <p className={classes.label}>{label}</p>
      <Amount paise={paise} />
    </div>
  </div>
);

/** @param {{ paise: number }} props */
function Amount({ paise }) {
  const text = formatMoney(paise);
  return (
    <>
      <p className={classes.amount}>
        {text.slice(0, -3)}
        <small>{text.slice(-3)}</small>
      </p>
      <p className={classes.words}>{amountInWords(paise)}</p>
    </>
  );
}

const AmountSkeleton = () => (
  <>
    <div className={classes.amount}>
      <Skeleton width="6.2em" height="1em" maw="100%" />
    </div>
    <div className={classes.words}>
      <Skeleton width="24em" height="1em" maw="100%" />
    </div>
  </>
);
