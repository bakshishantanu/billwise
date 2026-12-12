import { Stack, Table, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { SkeletonRows } from '../../shared/components/SkeletonRows.jsx';
import { StatusBadge } from '../../shared/components/StatusBadge.jsx';
import { TablePager } from '../../shared/components/TablePager.jsx';
import { ordersQuery } from '../../shared/queries.js';

const COLUMNS = ['Order', 'Customer', 'Customer PO', 'Status'];
const AMOUNTS = ['Billed', 'Billable', 'Outstanding'];

/** A sales rep's own orders: has it shipped, has it been billed, and if not, why? */
export function MyOrdersPage() {
  const [params, setParams] = useSearchParams();
  const page = params.get('page');
  const { data, error, refetch } = useQuery(ordersQuery(new URLSearchParams(page ? { page } : {})));
  return (
    <Stack>
      <Title order={1}>My orders</Title>
      {error ? (
        <LoadError error={error} onRetry={refetch} />
      ) : data?.total === 0 ? (
        <Nothing title="No orders yet">
          <Text size="sm">Sales orders with your name on them appear here.</Text>
        </Nothing>
      ) : (
        <div>
          <MyOrdersTable orders={data?.items} />
          {data && <TablePager {...data} onChange={(next) => setParams({ page: String(next) })} />}
        </div>
      )}
    </Stack>
  );
}

/** @param {{ orders: import('../../shared/queries.js').OrderListView['items'] | undefined }} props */
const MyOrdersTable = ({ orders }) => (
  <Table.ScrollContainer minWidth={820} type="native">
    <Table highlightOnHover>
      <Table.Thead>
        <Table.Tr>
          {COLUMNS.map((label) => (
            <Table.Th key={label}>{label}</Table.Th>
          ))}
          {AMOUNTS.map((label) => (
            <Table.Th key={label} ta="right">
              {label}
            </Table.Th>
          ))}
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {orders ? (
          orders.map(({ soNumber, customer, customerPo, status, totals }) => (
            <Table.Tr key={soNumber}>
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
          ))
        ) : (
          <SkeletonRows rows={5} columns={COLUMNS.length + AMOUNTS.length} />
        )}
      </Table.Tbody>
    </Table>
  </Table.ScrollContainer>
);
