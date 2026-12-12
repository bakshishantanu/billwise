import { Button, Group, Table, Text } from '@mantine/core';
import { Fragment } from 'react';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { PageLink } from '../../shared/components/PageLink.jsx';
import { shareOf, SkeletonRows } from '../../shared/components/SkeletonRows.jsx';
import { WideTable } from '../../shared/components/WideTable.jsx';
import { formatDate } from '../../shared/format.js';
import { approvalLink, quantity } from './queues.js';

/** @typedef {import('./queues.js').ExceptionItem} ExceptionItem */
/** @typedef {import('../../shared/components/SkeletonRows.jsx').TableColumn & { cell: (item: ExceptionItem) => import('react').ReactNode }} Column */
/** @typedef {(item: ExceptionItem, event: import('react').MouseEvent) => void} OnHandle */

/** @param {{ main: import('react').ReactNode, sub?: import('react').ReactNode }} props */
const TwoLines = ({ main, sub }) => (
  <>
    {main}
    {sub && (
      <Text size="xs" c="dimmed">
        {sub}
      </Text>
    )}
  </>
);

/** @type {Column} */
const ORDER = {
  label: 'Order',
  width: 5,
  cell: (item) => <TwoLines main={<OrderNumber soNumber={item.soNumber} />} sub={`line ${item.soLine}`} />,
};
/** @type {Column} */
const PART = { label: 'Part', width: 9, cell: (item) => <TwoLines main={item.part} sub={item.description} /> };
/** @type {Column} */
const HELD = { label: 'Held', width: 4, amount: true, cell: (item) => item.held.map(({ qty, unit }) => quantity(qty, unit)).join(', ') };
/** @type {Column} */
const SUPPLIERS = {
  label: 'Supplier',
  width: 9,
  cell: (item) =>
    item.suppliers.map((supplier) => (
      <TwoLines key={`${supplier.poNumber}:${supplier.poLine}`} main={supplier.name} sub={`${supplier.poNumber}, line ${supplier.poLine}`} />
    )),
};
/** @type {Column} */
const FILE_ROW = { label: 'File', width: 11, cell: (item) => <TwoLines main={item.fileName} sub={`row ${item.rowNumber}`} /> };
/** @type {Column} */
const SHIPPED_ROW = {
  label: 'Shipped',
  width: 9,
  cell: (item) => <TwoLines main={`${item.partShipped} × ${quantity(item.qty, item.uom)}`} sub={`${formatDate(item.shipDate)} · ${item.tracking}`} />,
};

/** The columns of each queue, before the one with the buttons. @type {Record<import('./queues.js').Kind, Column[]>} */
const COLUMNS = {
  'cancelled-but-shipped': [ORDER, PART, HELD, SUPPLIERS],
  'unapproved-substitution': [
    ORDER,
    { ...PART, label: 'Ordered' },
    { label: 'Came instead', width: 7, cell: (item) => <Text fw={600} size="sm">{item.shippedParts.join(', ')}</Text> },
    HELD,
    SUPPLIERS,
  ],
  'unmatched-shipment': [
    FILE_ROW,
    { label: 'Supplier', width: 9, cell: (item) => item.supplier.name },
    { label: 'Names', width: 6, cell: (item) => <TwoLines main={item.poNumber} sub={`line ${item.poLine}`} /> },
    SHIPPED_ROW,
  ],
  'over-shipment': [
    ORDER,
    PART,
    { label: 'Ordered', width: 4, amount: true, cell: (item) => quantity(item.ordered, item.unit) },
    { label: 'Shipped', width: 4, amount: true, cell: (item) => quantity(item.shipped, item.unit) },
    { label: 'Too many', width: 4, amount: true, cell: (item) => <Text fw={600} size="sm">{quantity(item.excess, item.unit)}</Text> },
    SUPPLIERS,
  ],
  duplicate: [
    FILE_ROW,
    { label: 'Repeats', width: 11, cell: (item) => <TwoLines main={item.duplicateOf.fileName} sub={`row ${item.duplicateOf.rowNumber}`} /> },
    ORDER,
    SHIPPED_ROW,
  ],
  'outstanding-po-line': [
    { label: 'PO line', width: 5, cell: (item) => <TwoLines main={item.poNumber} sub={`line ${item.poLine}`} /> },
    ORDER,
    PART,
    { label: 'Ordered', width: 4, amount: true, cell: (item) => quantity(item.ordered, item.unit) },
    { label: 'Shipped', width: 4, amount: true, cell: (item) => quantity(item.shipped, item.unit) },
    { label: 'To come', width: 4, amount: true, cell: (item) => <Text fw={600} size="sm">{quantity(item.outstanding, item.unit)}</Text> },
  ],
};

/** @param {import('./queues.js').Kind} kind */
const columnsOf = (kind) => [...COLUMNS[kind], { label: 'Action', width: kind === 'unapproved-substitution' ? 13 : 7 }];

/**
 * One queue's items; a supplier heading above each supplier's outstanding PO lines.
 * @param {{ kind: import('./queues.js').Kind, label: string, items?: ExceptionItem[], onHandle: OnHandle }} props
 *   no `items` while they load
 */
export function QueueTable({ kind, label, items, onHandle }) {
  const columns = columnsOf(kind);
  const bySupplier = kind === 'outstanding-po-line';
  return (
    <WideTable label={label} minWidth={900}>
      <Table highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            {columns.map(({ label: heading, width, amount }) => (
              <Table.Th key={heading} w={shareOf(width, columns)} ta={amount ? 'right' : undefined}>
                {heading}
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {items
            ? items.map((item, index) => (
                <Fragment key={item.refId}>
                  {bySupplier && item.supplier.code !== items[index - 1]?.supplier.code && (
                    <Table.Tr>
                      <Table.Th scope="rowgroup" colSpan={columns.length} bg="var(--mantine-color-default-hover)">
                        {item.supplier.name}
                      </Table.Th>
                    </Table.Tr>
                  )}
                  <ItemRow kind={kind} item={item} onHandle={onHandle} />
                </Fragment>
              ))
            : <SkeletonRows rows={4} columns={columns} />}
        </Table.Tbody>
      </Table>
    </WideTable>
  );
}

/** @param {{ kind: import('./queues.js').Kind, item: ExceptionItem, onHandle: OnHandle }} props */
function ItemRow({ kind, item, onHandle }) {
  return (
    <Table.Tr>
      {COLUMNS[kind].map(({ label, amount, cell }) => (
        <Table.Td key={label} ta={amount ? 'right' : undefined} style={{ overflowWrap: 'anywhere' }}>
          {cell(item)}
        </Table.Td>
      ))}
      <Table.Td>
        <Group gap="xs" wrap="nowrap">
          {kind === 'unapproved-substitution' && (
            <Button component={PageLink} to={approvalLink(item)} size="xs">
              Record approval
            </Button>
          )}
          <Button variant="default" size="xs" onClick={(event) => onHandle(item, event)}>
            Mark handled
          </Button>
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}
