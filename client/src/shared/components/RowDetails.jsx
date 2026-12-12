import { Table } from '@mantine/core';
import { useState } from 'react';
import motion from '../motion.module.css';
import classes from './RowDetails.module.css';

/**
 * What a table row has to tell, in a row of its own below it, opened and closed
 * by a `RowToggle`. It is made when first opened, and then kept.
 * @param {{ id: string, label: string, open: boolean, columns: number, children: import('react').ReactNode }} props
 */
export function RowDetails({ id, label, open, columns, children }) {
  const [made, setMade] = useState(open);
  if (open && !made) {
    setMade(true);
  }
  return (
    made && (
      <Table.Tr hidden={!open} className={`${classes.details} ${motion.leaves}`}>
        <Table.Td colSpan={columns} p={0}>
          <section id={id} aria-label={label} data-folded={!open || undefined} className={motion.unfolds}>
            <div>
              <div className={classes.content}>{children}</div>
            </div>
          </section>
        </Table.Td>
      </Table.Tr>
    )
  );
}
