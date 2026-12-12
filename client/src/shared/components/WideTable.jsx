import { Table } from '@mantine/core';
import { useElementSize } from '@mantine/hooks';
import classes from './WideTable.module.css';

/**
 * A table that scrolls inside its own box when the screen is too narrow for
 * it. The box then takes focus, so that the arrow keys scroll it too.
 * @param {{ label: string, minWidth: number, children: import('react').ReactNode }} props `label` says what is listed
 */
export function WideTable({ label, minWidth, children }) {
  const { ref, width } = useElementSize();
  const scrolls = width > 0 && width < minWidth;
  return (
    <Table.ScrollContainer
      ref={ref}
      minWidth={minWidth}
      type="native"
      className={classes.box}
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
