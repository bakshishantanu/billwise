import { Table } from '@mantine/core';
import { shareOf } from './SkeletonRows.jsx';

/** The headings of a table that can't be sorted. @param {{ columns: import('./SkeletonRows.jsx').TableColumn[] }} props */
export const ColumnHeadings = ({ columns }) => (
  <Table.Thead>
    <Table.Tr>
      {columns.map(({ label, width, amount }) => (
        <Table.Th key={label} w={shareOf(width, columns)} ta={amount ? 'right' : undefined}>
          {label}
        </Table.Th>
      ))}
    </Table.Tr>
  </Table.Thead>
);
