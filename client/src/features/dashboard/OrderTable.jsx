import { Table, UnstyledButton } from '@mantine/core';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { ReasonChip, WarningChip } from '../../shared/components/Chip.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { shareOf, SkeletonRows } from '../../shared/components/SkeletonRows.jsx';
import { StatusBadge } from '../../shared/components/StatusBadge.jsx';
import { WideTable } from '../../shared/components/WideTable.jsx';
import classes from './OrderTable.module.css';

/** @typedef {import('./orderSearch.js').OrderListItem} OrderListItem */
/** @typedef {import('./orderSearch.js').SortField} SortField */

/** @type {Array<import('../../shared/components/SkeletonRows.jsx').TableColumn & { sort?: SortField }>} */
const COLUMNS = [
  { label: 'Order', width: 4, sort: 'soNumber' },
  { label: 'Customer and their PO', width: 11, sort: 'customer' },
  { label: 'Rep', width: 5.5 },
  { label: 'Suppliers', width: 7 },
  { label: 'Status', width: 8.5 },
  { label: 'Billable', width: 6, sort: 'billable', amount: true },
  { label: 'Held', width: 6, sort: 'held', amount: true },
  { label: 'Outstanding', width: 6.5, sort: 'outstanding', amount: true },
];

/**
 * @param {{ orders: OrderListItem[] | undefined, sort: string | null, onSort: (field: SortField) => void }} props
 *   no `orders` while they load; `sort` as in the address
 */
export function OrderTable({ orders, sort, onSort }) {
  return (
    <WideTable label="Sales orders" minWidth={920}>
      <Table highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            {COLUMNS.map((column) => (
              <Heading key={column.label} column={column} sort={sort ?? 'soNumber'} onSort={onSort} />
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {orders ? (
            orders.map((order) => <OrderRow key={order.soNumber} order={order} />)
          ) : (
            <SkeletonRows rows={10} columns={COLUMNS} height="2.5rem" />
          )}
        </Table.Tbody>
      </Table>
    </WideTable>
  );
}

/** @param {{ column: typeof COLUMNS[number], sort: string, onSort: (field: SortField) => void }} props */
function Heading({ column, sort, onSort }) {
  const { label, sort: field, amount } = column;
  const width = shareOf(column.width, COLUMNS);
  const className = amount ? classes.amount : undefined;
  if (!field) {
    return <Table.Th w={width} className={className}>{label}</Table.Th>;
  }
  const sorted = sort === field ? 'ascending' : sort === `-${field}` ? 'descending' : 'none';
  const Icon = { ascending: ArrowUp, descending: ArrowDown, none: ChevronsUpDown }[sorted];
  return (
    <Table.Th w={width} className={className} aria-sort={sorted}>
      <UnstyledButton className={classes.sort} data-sorted={sorted !== 'none' || undefined} onClick={() => onSort(field)}>
        {label}
        <Icon size={14} aria-hidden />
      </UnstyledButton>
    </Table.Th>
  );
}

/** @param {{ order: OrderListItem }} props */
const OrderRow = ({ order }) => (
  <Table.Tr>
    <Table.Td>
      <OrderNumber soNumber={order.soNumber} />
    </Table.Td>
    <Table.Td className={classes.customer}>
      {order.customer.name}
      <div className={classes.second}>{order.customerPo}</div>
    </Table.Td>
    <Table.Td className={classes.rep}>{order.rep.name}</Table.Td>
    <Table.Td className={classes.suppliers}>
      {order.suppliers.map(({ code, name }) => (
        <div key={code}>{name}</div>
      ))}
    </Table.Td>
    <Table.Td>
      <StatusBadge code={order.status.code} />
      {(order.holdCodes.length > 0 || order.warnings.length > 0) && (
        <div className={classes.chips}>
          {order.holdCodes.map((code) => (
            <ReasonChip key={code} code={code} />
          ))}
          {order.warnings.map(({ code }) => (
            <WarningChip key={code} code={code} />
          ))}
        </div>
      )}
    </Table.Td>
    <Table.Td className={classes.amount}>
      <Money paise={order.totals.billablePaise} strong />
    </Table.Td>
    <Table.Td className={classes.amount}>
      <Money paise={order.totals.heldPaise} />
    </Table.Td>
    <Table.Td className={classes.amount}>
      <Money paise={order.totals.outstandingPaise} />
    </Table.Td>
  </Table.Tr>
);
