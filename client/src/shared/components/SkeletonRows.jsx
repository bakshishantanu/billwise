import { Skeleton, Table } from '@mantine/core';

/**
 * Table rows while the real ones load.
 * @param {{ rows: number, columns: number, height?: string }} props `height` of one cell's content
 */
export const SkeletonRows = ({ rows, columns, height = '1.45em' }) =>
  Array.from({ length: rows }, (_, row) => (
    <Table.Tr key={row} aria-hidden>
      {Array.from({ length: columns }, (__, column) => (
        <Table.Td key={column}>
          <Skeleton height={height} />
        </Table.Td>
      ))}
    </Table.Tr>
  ));
