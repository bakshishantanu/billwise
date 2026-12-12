import { Table, Text, Title } from '@mantine/core';
import { WideTable } from '../../shared/components/WideTable.jsx';
import { OrderLine } from './OrderLine.jsx';

const COLUMNS = ['Line', 'Description'];
const AMOUNTS = ['Ordered', 'Shipped', 'Invoiced', 'Billable', 'Unit price', 'Billable amount'];

/** @param {{ order: import('../../shared/queries.js').OrderView }} props */
export const OrderLines = ({ order: { soNumber, lines } }) => (
  <section aria-labelledby="order-lines">
    <Title order={2} id="order-lines">
      Lines
    </Title>
    <Text size="sm" c="dimmed" mb="xs">
      Open a line to see the purchase order, shipments and invoices behind its figures.
    </Text>
    <WideTable label="Lines" minWidth={900}>
      <Table>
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
            <Table.Th>Status</Table.Th>
          </Table.Tr>
        </Table.Thead>
        {lines.map((line) => (
          <OrderLine key={line.soLine} soNumber={soNumber} line={line} columns={COLUMNS.length + AMOUNTS.length + 1} />
        ))}
      </Table>
    </WideTable>
  </section>
);
