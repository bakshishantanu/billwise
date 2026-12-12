import { Button, Table, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { PagedTable, usePageNumber } from '../../shared/components/PagedTable.jsx';
import { StatusBadge } from '../../shared/components/StatusBadge.jsx';
import { formatDate } from '../../shared/format.js';
import { approvalsQuery } from '../../shared/queries.js';

const COLUMNS = [
  { label: 'Order', width: 4.5 },
  { label: 'Ordered', width: 6 },
  { label: 'Came instead', width: 7 },
  { label: 'Approved by', width: 14 },
  { label: 'Approved on', width: 6 },
  { label: 'Recorded by', width: 8 },
  { label: 'Status', width: 5.5 },
  { label: 'Change', width: 5 },
];

/** @typedef {(approval: import('./useChangeApprovals.js').Approval, event: import('react').MouseEvent) => void} OnRevoke */

/** Every approval, the last one recorded first. Revoked ones stay, as a record. @param {{ onRevoke: OnRevoke }} props */
export function ApprovalList({ onRevoke }) {
  const page = usePageNumber();
  return (
    <PagedTable
      label="Substitute approvals"
      result={useQuery(approvalsQuery(page))}
      columns={COLUMNS}
      minWidth={900}
      empty={
        <Nothing title="No approvals yet">
          <Text size="sm">When a customer agrees to another part than the one ordered, record it here.</Text>
        </Nothing>
      }
      row={(approval) => <ApprovalRow key={approval.id} approval={approval} onRevoke={onRevoke} />}
    />
  );
}

/** @param {{ approval: import('./useChangeApprovals.js').Approval, onRevoke: OnRevoke }} props */
function ApprovalRow({ approval, onRevoke }) {
  const { soNumber, soLine, orderedPart, substitutePart, approvedBy, approvedOn, recordedBy, sourceNote, active } = approval;
  return (
    <Table.Tr>
      <Table.Td>
        <OrderNumber soNumber={soNumber} />
        <Text size="xs" c="dimmed">
          line {soLine}
        </Text>
      </Table.Td>
      <Table.Td>{orderedPart}</Table.Td>
      <Table.Td fw={600}>{substitutePart}</Table.Td>
      <Table.Td style={{ overflowWrap: 'anywhere' }}>
        {approvedBy}
        <Text size="xs" c="dimmed">
          {sourceNote}
        </Text>
      </Table.Td>
      <Table.Td>{formatDate(approvedOn)}</Table.Td>
      <Table.Td>{recordedBy.name}</Table.Td>
      <Table.Td>
        <StatusBadge code={active ? 'APPROVED' : 'REVOKED'} />
      </Table.Td>
      <Table.Td>
        {active && (
          <Button
            variant="default"
            size="xs"
            aria-label={`Revoke ${substitutePart} on ${soNumber}, line ${soLine}`}
            onClick={(event) => onRevoke(approval, event)}
          >
            Revoke
          </Button>
        )}
      </Table.Td>
    </Table.Tr>
  );
}
