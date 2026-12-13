import { Stack, Table, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { CustomerName } from '../../shared/components/CustomerName.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { PagedTable, usePageNumber } from '../../shared/components/PagedTable.jsx';
import { countOf } from '../../shared/format.js';
import { partialInvoicesLabel } from '../../shared/labels.js';
import { customersQuery } from '../../shared/queries.js';

const COLUMNS = [
  { label: 'Customer', width: 14 },
  { label: 'Billing contact', width: 15 },
  { label: 'Partial invoices', width: 7 },
  { label: 'Payment terms', width: 7 },
];

/** Every customer, and how each one wants to be billed. */
export function CustomersPage() {
  const page = usePageNumber();
  return (
    <Stack>
      <Title order={1}>Customers</Title>
      <PagedTable
        label="Customers"
        result={useQuery(customersQuery(page))}
        columns={COLUMNS}
        minWidth={760}
        empty={
          <Nothing title="No customers yet">
            <Text size="sm">Customers come with the demo data. They can’t be added here.</Text>
          </Nothing>
        }
        row={(customer) => <CustomerRow key={customer.code} customer={customer} />}
      />
    </Stack>
  );
}

/** @param {{ customer: import('../../shared/queries.js').Customer }} props */
const CustomerRow = ({ customer }) => (
  <Table.Tr>
    <Table.Td fw={600}>
      <CustomerName customer={customer} />
    </Table.Td>
    <Table.Td style={{ overflowWrap: 'anywhere' }}>
      {customer.billingContact?.name ?? 'None on file'}
      <Text size="xs" c="dimmed">
        {customer.billingContact?.email}
      </Text>
    </Table.Td>
    <Table.Td>{partialInvoicesLabel(customer.policy)}</Table.Td>
    <Table.Td>{countOf(customer.policy.paymentTermsDays, 'day')}</Table.Td>
  </Table.Tr>
);
