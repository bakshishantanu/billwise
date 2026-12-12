import { useId } from 'react';
import classes from './ChequeLines.module.css';

const WIDTH = 1160;
const HEIGHT = 214;
const STRANDS = 34;
const STEP = 8;

/**
 * One wave of the guilloche: the fine-line pattern printed on bank cheques.
 * @param {number} strand
 */
function strandPath(strand) {
  const points = [];
  for (let x = 0; x <= WIDTH; x += STEP) {
    const swell = Math.sin((x / WIDTH) * Math.PI * 3 + 0.5);
    const y = HEIGHT / 2 + Math.sin(x / 92 + strand * 0.185) * (62 + 34 * swell) + Math.sin(x / 31 - strand * 0.37) * 11 * swell;
    points.push(`${x} ${y.toFixed(1)}`);
  }
  return `M${points.join('L')}`;
}

const PATTERN = Array.from({ length: STRANDS }, (_, strand) => strandPath(strand)).join('');

/**
 * Cheque-paper lines behind an amount; decoration only. The parent needs
 * `position: relative`.
 * @param {{ className?: string }} props
 */
export function ChequeLines({ className }) {
  const gradient = useId();
  return (
    <svg
      className={`${classes.lines} ${className ?? ''}`}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <linearGradient id={gradient}>
        <stop offset="0" className={classes.rose} />
        <stop offset="0.5" className={classes.gold} />
        <stop offset="1" className={classes.mint} />
      </linearGradient>
      <path d={PATTERN} stroke={`url(#${gradient})`} />
    </svg>
  );
}
