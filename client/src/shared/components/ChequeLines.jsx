import { useEffect, useRef } from 'react';
import { keepDrawing } from '../chequeDrawing.js';
import classes from './ChequeLines.module.css';

/**
 * Living cheque-paper lines behind an amount; decoration only. The parent needs
 * `position: relative`.
 * @param {{ className?: string }} props
 */
export function ChequeLines({ className }) {
  const canvas = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  useEffect(() => canvas.current && keepDrawing(canvas.current), []);
  return <canvas ref={canvas} className={`${classes.lines} ${className ?? ''}`} aria-hidden />;
}
