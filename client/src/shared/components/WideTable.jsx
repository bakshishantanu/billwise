import { Table } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { sideways } from '../sideways.module.css';
import classes from './WideTable.module.css';

/** Whether a box holds more than it can show at once, sideways. */
function useScrollsSideways() {
  const box = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const { current } = box;
    const observer = new ResizeObserver(() => setScrolls(current.scrollWidth > current.clientWidth));
    observer.observe(current);
    observer.observe(current.querySelector('table'));
    return () => observer.disconnect();
  }, []);
  return { box, scrolls };
}

/**
 * A table that scrolls inside its own box when there is no room for all of it.
 * The box then takes focus, so that the arrow keys scroll it too.
 * @param {{ label: string, minWidth: number, children: import('react').ReactNode }} props
 *   `label` says what is listed; `children` is the `Table`
 */
export function WideTable({ label, minWidth, children }) {
  const { box, scrolls } = useScrollsSideways();
  return (
    <Table.ScrollContainer
      ref={box}
      minWidth={minWidth}
      type="native"
      className={`${classes.box} ${sideways}`}
      {...(scrolls && { role: 'region', 'aria-label': `${label} table`, tabIndex: 0 })}
    >
      {children}
    </Table.ScrollContainer>
  );
}

/**
 * Sentences in a row of their own: they stay in view, and wrap to the width of
 * the box instead of the table's.
 * @param {{ children: import('react').ReactNode }} props
 */
export const StaysInView = ({ children }) => <div className={classes.stays}>{children}</div>;
