import { Skeleton, Table } from '@mantine/core';

/**
 * A table column: its heading, the `width` of what it usually holds, in rem,
 * and whether it is a number, set to the right.
 * @typedef {{ label: string, width: number, amount?: boolean }} TableColumn
 */

/**
 * Table rows while the real ones load: as high as a real row, and in each cell
 * one quiet line as wide as what is coming, so that the headings stay put.
 * @param {{ rows: number, columns: TableColumn[], height?: string }} props `height` of a real cell's content
 */
export const SkeletonRows = ({ rows, columns, height = '1.3125rem' }) =>
  Array.from({ length: rows }, (_, row) => (
    <Table.Tr key={row} aria-hidden>
      {columns.map(({ label, width, amount }) => (
        <Table.Td key={label}>
          <div style={{ height, paddingTop: '0.1875rem' }}>
            <Skeleton height="0.875rem" width={`${width}rem`} ml={amount ? 'auto' : 0} />
          </div>
        </Table.Td>
      ))}
    </Table.Tr>
  ));

/**
 * How much of a table a column takes. Said outright, so that the columns stay
 * where they are when the rows become others.
 * @param {number} width
 * @param {TableColumn[]} columns
 */
export const shareOf = (width, columns) => `${(100 * width) / columns.reduce((sum, column) => sum + column.width, 0)}%`;
