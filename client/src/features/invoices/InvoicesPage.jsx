import { Stack, Table, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { InvoiceNumber } from '../../shared/components/InvoiceNumber.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { PagedTable, usePageNumber } from '../../shared/components/PagedTable.jsx';
import { formatDate } from '../../shared/format.js';
import { invoicesQuery } from '../../shared/queries.js';

const COLUMNS = [
  { label: 'Invoice', width: 4.5 },
  { label: 'Date', width: 5 },
  { label: 'Customer', width: 12.5 },
  { label: 'Customer PO', width: 8 },
  { label: 'Order', width: 4 },
  { label: 'Total', width: 6, amount: true },
];

/** Every invoice, newest first. */
export function InvoicesPage() {
  const page = usePageNumber();
  return (
    <Stack>
      <Title order={1}>Invoices</Title>
      <PagedTable
        label="Invoices"
        result={useQuery(invoicesQuery(page))}
        columns={COLUMNS}
        minWidth={760}
        empty={
          <Nothing title="No invoices yet">
            <Text size="sm">Open an order that is ready to bill and choose Create invoice.</Text>
          </Nothing>
        }
        row={(invoice) => <InvoiceRow key={invoice.invoiceNumber} invoice={invoice} />}
      />
    </Stack>
  );
}

/** @param {{ invoice: import('../../shared/queries.js').InvoiceListView['items'][number] }} props */
const InvoiceRow = ({ invoice: { invoiceNumber, invoiceDate, customer, customerPo, soNumber, totalPaise } }) => (
  <Table.Tr>
    <Table.Td>
      <InvoiceNumber invoiceNumber={invoiceNumber} />
    </Table.Td>
    <Table.Td>{formatDate(invoiceDate)}</Table.Td>
    <Table.Td>{customer.name}</Table.Td>
    <Table.Td c="dimmed">{customerPo}</Table.Td>
    <Table.Td>
      <OrderNumber soNumber={soNumber} />
    </Table.Td>
    <Table.Td ta="right">
      <Money paise={totalPaise} />
    </Table.Td>
  </Table.Tr>
);
