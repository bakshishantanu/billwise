import { Button, Select, Stack, Table, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { CustomerName } from '../../shared/components/CustomerName.jsx';
import { InvoiceNumber } from '../../shared/components/InvoiceNumber.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { PagedTable, usePageNumber } from '../../shared/components/PagedTable.jsx';
import { formatMoment } from '../../shared/format.js';
import { auditQuery } from '../../shared/queries.js';
import { useAddressSearch } from '../../shared/useAddressSearch.js';
import { ACTION_CHOICES, describeChange } from './describeChange.js';

const COLUMNS = [
  { label: 'When', width: 7 },
  { label: 'Who', width: 7 },
  { label: 'What changed', width: 30 },
];

const CHOICES = [{ value: '', label: 'All changes' }, ...ACTION_CHOICES];

/** Who changed what, and when, newest first. The address holds the filter and the page. */
export function AuditPage() {
  const page = usePageNumber();
  const [search, setSearch] = useAddressSearch();
  const action = search.get('action') ?? '';
  /** Always from page 1. @param {string} wanted */
  const show = (wanted) => setSearch(wanted ? { action: wanted } : {});

  return (
    <Stack>
      <Title order={1}>Audit log</Title>
      <Select
        aria-label="Kind of change"
        data={CHOICES}
        value={action}
        onChange={show}
        allowDeselect={false}
        w="16rem"
        maxDropdownHeight="18rem"
      />
      <PagedTable
        label="Audit log"
        result={useQuery(auditQuery({ page, action }))}
        columns={COLUMNS}
        minWidth={760}
        empty={<NoChanges filtered={action !== ''} onShowAll={() => show('')} />}
        row={(event) => <EventRow key={event.id} event={event} />}
      />
    </Stack>
  );
}

/** @param {{ filtered: boolean, onShowAll: () => void }} props */
const NoChanges = ({ filtered, onShowAll }) =>
  filtered ? (
    <Nothing title="No changes of this kind yet">
      <Button variant="default" onClick={onShowAll}>
        Show all changes
      </Button>
    </Nothing>
  ) : (
    <Nothing title="Nothing has been changed yet">
      <Text size="sm">Invoices, imports, approvals, handled exceptions and policy changes appear here, with who made them.</Text>
    </Nothing>
  );

/** @param {{ event: import('../../shared/queries.js').AuditEvent }} props */
const EventRow = ({ event }) => (
  <Table.Tr>
    <Table.Td>{formatMoment(event.at)}</Table.Td>
    <Table.Td>{event.actor.name}</Table.Td>
    <Table.Td style={{ overflowWrap: 'anywhere' }}>
      {describeChange(event).map((part, index) => (
        // The parts of a sentence never change places.
        <SentencePart key={index} part={part} />
      ))}
    </Table.Td>
  </Table.Tr>
);

/** @param {{ part: import('./describeChange.js').Part }} props */
function SentencePart({ part }) {
  if (typeof part === 'string') {
    return part;
  }
  if ('invoice' in part) {
    return <InvoiceNumber invoiceNumber={part.invoice} />;
  }
  if ('order' in part) {
    return <OrderNumber soNumber={part.order} />;
  }
  return (
    <Text span inherit fw={600}>
      <CustomerName customer={{ code: part.customer, name: part.customer }} />
    </Text>
  );
}
