import { Table, UnstyledButton } from '@mantine/core';
import { Check } from 'lucide-react';
import { ColumnHeadings } from '../../shared/components/ColumnHeadings.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { SkeletonRows } from '../../shared/components/SkeletonRows.jsx';
import { WideTable } from '../../shared/components/WideTable.jsx';
import { formatCount } from '../../shared/format.js';
import classes from './CustomerTable.module.css';

const COLUMNS = [
  { label: 'Customer', width: 14 },
  { label: 'Orders', width: 4, amount: true },
  { label: 'Ready to invoice', width: 7, amount: true },
];

/** @typedef {import('./ReadyByCustomer.jsx').CustomerViewProps} CustomerViewProps */

/** The figures of the bars, in columns. @param {CustomerViewProps} props */
export const CustomerTable = ({ customers, chosen, onChoose }) => (
  <WideTable label="Customers to invoice" minWidth={480}>
    <Table highlightOnHover>
      <ColumnHeadings columns={COLUMNS} />
      <Table.Tbody>
        {customers ? (
          customers.map((ready) => (
            <CustomerRow
              key={ready.customer.code}
              ready={ready}
              chosen={ready.customer.code === chosen}
              onChoose={() => onChoose(ready.customer.code)}
            />
          ))
        ) : (
          <SkeletonRows rows={7} columns={COLUMNS} />
        )}
      </Table.Tbody>
    </Table>
  </WideTable>
);

/** @param {{ ready: CustomerViewProps['customers'][number], chosen: boolean, onChoose: () => void }} props */
const CustomerRow = ({ ready: { customer, amountPaise, orders }, chosen, onChoose }) => (
  <Table.Tr bg={chosen ? 'ink.1' : undefined}>
    <Table.Td>
      <UnstyledButton className={classes.customer} aria-pressed={chosen} onClick={onChoose}>
        {customer.name}
        {chosen && <Check size={16} aria-hidden />}
      </UnstyledButton>
    </Table.Td>
    <Table.Td ta="right">{formatCount(orders)}</Table.Td>
    <Table.Td ta="right">
      <Money paise={amountPaise} strong />
    </Table.Td>
  </Table.Tr>
);
