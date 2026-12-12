import { Skeleton, Table } from '@mantine/core';

/**
 * Table rows while the real ones load: as high as a real row, one quiet line
 * in each cell.
 * @param {{ rows: number, columns: number, height?: string }} props `height` of a real cell's content
 */
export const SkeletonRows = ({ rows, columns, height = '1.25rem' }) =>
  Array.from({ length: rows }, (_, row) => (
    <Table.Tr key={row} aria-hidden>
      {Array.from({ length: columns }, (__, column) => (
        <Table.Td key={column}>
          <div style={{ height, paddingTop: '0.1875rem' }}>
            <Skeleton height="0.875rem" width="80%" />
          </div>
        </Table.Td>
      ))}
    </Table.Tr>
  ));
