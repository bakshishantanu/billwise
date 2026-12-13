import { Table, Text } from '@mantine/core';
import { shareOf } from '../../shared/components/SkeletonRows.jsx';
import { WideTable } from '../../shared/components/WideTable.jsx';
import { formatMoment } from '../../shared/format.js';
import { nameOf, queueOf, refName } from './queues.js';

const COLUMNS = [
  { label: 'Queue', width: 9 },
  { label: 'Item', width: 12 },
  { label: 'Note', width: 18 },
  { label: 'Handled by', width: 8 },
  { label: 'When', width: 9 },
];

/** Everything marked handled, newest first; never removed. @param {{ handled: import('./queues.js').HandledItem[] }} props */
export const HandledTable = ({ handled }) => (
  <WideTable label="Handled exceptions" minWidth={900}>
    <Table highlightOnHover>
      <Table.Thead>
        <Table.Tr>
          {COLUMNS.map(({ label, width }) => (
            <Table.Th key={label} w={shareOf(width, COLUMNS)}>
              {label}
            </Table.Th>
          ))}
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {handled.map(({ kind, refId, item, note, handledBy, handledAt }) => (
          <Table.Tr key={`${kind}|${refId}`}>
            <Table.Td>{queueOf(kind).label}</Table.Td>
            <Table.Td>
              {item ? (
                nameOf(item)
              ) : (
                <>
                  {refName(kind, refId)}
                  <Text size="xs" c="dimmed">
                    no longer in a queue
                  </Text>
                </>
              )}
            </Table.Td>
            <Table.Td style={{ overflowWrap: 'anywhere' }}>{note}</Table.Td>
            <Table.Td>{handledBy.name}</Table.Td>
            <Table.Td>{formatMoment(handledAt)}</Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  </WideTable>
);
