import { Table, Text, Title } from '@mantine/core';
import { Fragment } from 'react';
import { Chip } from '../../shared/components/Chip.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { WideTable } from '../../shared/components/WideTable.jsx';
import { countOf, formatDifference, formatMoney } from '../../shared/format.js';
import { CAUSE_LABELS } from '../../shared/labels.js';
import classes from './SpreadsheetCheck.module.css';

/** @typedef {import('../../shared/queries.js').SpreadsheetCheckView['orders'][number]} CheckedOrder */

/** Every order the two disagree on, and why; those that agree in one line. @param {{ orders: CheckedOrder[] }} props */
export function DifferingOrders({ orders }) {
  const differing = orders.filter((order) => order.differencePaise !== 0);
  const agreeing = orders.filter((order) => order.differencePaise === 0);
  return (
    <section aria-labelledby="differing-orders">
      <Title order={2} id="differing-orders" mb="xs">
        {countOf(differing.length, 'order differs', 'orders differ')}
      </Title>
      {differing.length > 0 && (
        <WideTable label="Orders that differ" minWidth={760}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Order</Table.Th>
                <Table.Th>Customer, and why the figures differ</Table.Th>
                <Table.Th ta="right">Spreadsheet</Table.Th>
                <Table.Th ta="right">Billwise</Table.Th>
                <Table.Th ta="right">Difference</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {differing.map((order) => (
                <DifferingOrder key={order.soNumber} order={order} />
              ))}
            </Table.Tbody>
          </Table>
        </WideTable>
      )}
      {agreeing.length > 0 && (
        <Text size="sm" mt="md" px="0.5rem">
          {countOf(agreeing.length, 'order agrees', 'orders agree')}:{' '}
          {agreeing.map(({ soNumber }, index) => (
            <Fragment key={soNumber}>
              {index > 0 && ', '}
              <OrderNumber soNumber={soNumber} />
            </Fragment>
          ))}
        </Text>
      )}
    </section>
  );
}

/** @param {{ order: CheckedOrder }} props */
const DifferingOrder = ({ order }) => (
  <Table.Tr>
    <Table.Td>
      <OrderNumber soNumber={order.soNumber} />
    </Table.Td>
    <Table.Td>
      {order.customer.name}
      <ul className={classes.causes}>
        {order.causes.map(({ kind, code, soLine, amountPaise, explanation }) => (
          <li key={`${code} ${soLine}`}>
            <Chip kind={kind === 'OVER_BILLING' ? 'warning' : 'quiet'}>{CAUSE_LABELS[kind]}</Chip>
            <span>
              {formatMoney(amountPaise)}: {explanation}
            </span>
          </li>
        ))}
        {order.unexplainedPaise !== 0 && (
          <li>
            <Chip kind="error">Not explained</Chip> {formatDifference(order.unexplainedPaise)}
          </li>
        )}
      </ul>
      {order.note && <p className={classes.note}>Note on the sheet: “{order.note}”</p>}
    </Table.Td>
    <Table.Td ta="right">
      <Money paise={order.sheetPaise} />
    </Table.Td>
    <Table.Td ta="right">
      <Money paise={order.billwisePaise} strong />
    </Table.Td>
    <Table.Td ta="right" className={classes.difference}>
      {formatDifference(order.differencePaise)}
    </Table.Td>
  </Table.Tr>
);
