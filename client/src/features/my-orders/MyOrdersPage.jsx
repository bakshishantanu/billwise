import { Stack, Table, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { Money } from '../../shared/components/Money.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { PagedTable, usePageNumber } from '../../shared/components/PagedTable.jsx';
import { StatusBadge } from '../../shared/components/StatusBadge.jsx';
import { ordersQuery } from '../../shared/queries.js';

const COLUMNS = [
  { label: 'Order', width: 4 },
  { label: 'Customer', width: 12.5 },
  { label: 'Customer PO', width: 8 },
  { label: 'Status', width: 7 },
  { label: 'Billed', width: 6, amount: true },
  { label: 'Billable', width: 6, amount: true },
  { label: 'Outstanding', width: 6.5, amount: true },
];

/** A sales rep's own orders: has it shipped, has it been billed, and if not, why? */
export function MyOrdersPage() {
  const page = usePageNumber();
  return (
    <Stack>
      <Title order={1}>My orders</Title>
      <PagedTable
        label="My orders"
        result={useQuery(ordersQuery(new URLSearchParams({ page })))}
        columns={COLUMNS}
        minWidth={820}
        empty={
          <Nothing title="No orders yet">
            <Text size="sm">Sales orders with your name on them appear here.</Text>
          </Nothing>
        }
        row={(order) => <MyOrder key={order.soNumber} order={order} />}
      />
    </Stack>
  );
}

/** @param {{ order: import('../../shared/queries.js').OrderListView['items'][number] }} props */
const MyOrder = ({ order: { soNumber, customer, customerPo, status, totals } }) => (
  <Table.Tr>
    <Table.Td>
      <OrderNumber soNumber={soNumber} />
    </Table.Td>
    <Table.Td>{customer.name}</Table.Td>
    <Table.Td c="dimmed">{customerPo}</Table.Td>
    <Table.Td>
      <StatusBadge code={status.code} label={status.label} />
    </Table.Td>
    <Table.Td ta="right">
      <Money paise={totals.invoicedPaise} />
    </Table.Td>
    <Table.Td ta="right">
      <Money paise={totals.billablePaise} strong />
    </Table.Td>
    <Table.Td ta="right">
      <Money paise={totals.outstandingPaise} />
    </Table.Td>
  </Table.Tr>
);
