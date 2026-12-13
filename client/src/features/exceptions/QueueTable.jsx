import { Button, Stack, Table, Text } from '@mantine/core';
import { Fragment } from 'react';
import { ApproveLinks } from '../../shared/components/ApproveLinks.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { shareOf, SkeletonRows } from '../../shared/components/SkeletonRows.jsx';
import { WideTable } from '../../shared/components/WideTable.jsx';
import { formatDate } from '../../shared/format.js';
import { nameOf, quantity } from './queues.js';

/**
 * @typedef {import('./queues.js').Kind} Kind
 * @typedef {import('./queues.js').ExceptionItem} ExceptionItem
 */
/**
 * The items of one kind.
 * @template {Kind} K
 * @typedef {Extract<ExceptionItem, { kind: K }>} ItemOf
 */
/**
 * A column, for the items it can show.
 * @template {ExceptionItem} T
 * @typedef {import('../../shared/components/SkeletonRows.jsx').TableColumn & { cell: (item: T) => import('react').ReactNode }} Column
 */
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

/** @type {Column<Exclude<ExceptionItem, ItemOf<'unmatched-shipment'>>>} */
const ORDER = {
  label: 'Order',
  width: 5,
  cell: (item) => <TwoLines main={<OrderNumber soNumber={item.soNumber} />} sub={`line ${item.soLine}`} />,
};
/** @type {Column<ItemOf<'cancelled-but-shipped' | 'unapproved-substitution' | 'over-shipment' | 'outstanding-po-line'>>} */
const PART = { label: 'Part', width: 9, cell: (item) => <TwoLines main={item.part} sub={item.description} /> };
/** @type {Column<ItemOf<'cancelled-but-shipped' | 'unapproved-substitution'>>} */
const HELD = { label: 'Held', width: 4, amount: true, cell: (item) => item.held.map(({ qty, unit }) => quantity(qty, unit)).join(', ') };
/** @type {Column<ItemOf<'cancelled-but-shipped' | 'unapproved-substitution' | 'over-shipment'>>} */
const SUPPLIERS = {
  label: 'Supplier',
  width: 9,
  cell: (item) =>
    item.suppliers.map((supplier) => (
      <TwoLines key={`${supplier.poNumber}:${supplier.poLine}`} main={supplier.name} sub={`${supplier.poNumber}, line ${supplier.poLine}`} />
    )),
};
/** @type {Column<ItemOf<'unmatched-shipment' | 'duplicate'>>} */
const FILE_ROW = { label: 'File', width: 11, cell: (item) => <TwoLines main={item.fileName} sub={`row ${item.rowNumber}`} /> };
/** @type {Column<ItemOf<'unmatched-shipment' | 'duplicate'>>} */
const SHIPPED_ROW = {
  label: 'Shipped',
  width: 9,
  cell: (item) => <TwoLines main={`${item.partShipped} × ${quantity(item.qty, item.uom)}`} sub={`${formatDate(item.shipDate)} · ${item.tracking}`} />,
};

/** @param {ItemOf<'outstanding-po-line'>} item */
const toCome = ({ outstanding, unit, unconverted }) => (
  <TwoLines
    main={
      <Text fw={600} size="sm">
        {quantity(outstanding, unit)}
      </Text>
    }
    sub={
      unconverted.length > 0 &&
      `Also came: ${unconverted.map((row) => quantity(row.qty, row.unit)).join(', ')}, which can’t be counted in ${unit}`
    }
  />
);

/**
 * The columns of each queue, before the one with the buttons.
 * @type {{ [K in Kind]: Array<Column<ItemOf<K>>> }}
 */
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
    { label: 'Arrived', width: 4, amount: true, cell: (item) => quantity(item.arrived, item.unit) },
    { label: 'To come', width: 5, amount: true, cell: toCome },
  ],
};

/** @param {Kind} kind */
const columnsOf = (kind) => [...COLUMNS[kind], { label: 'Action', width: kind === 'unapproved-substitution' ? 13 : 7 }];

/**
 * One queue's items; a supplier heading above each supplier's outstanding PO lines.
 * @param {{ kind: Kind, label: string, items?: ExceptionItem[], onHandle: OnHandle }} props
 *   no `items` while they load
 */
export function QueueTable({ kind, label, items, onHandle }) {
  const columns = columnsOf(kind);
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
            ? items.map((item, index) => {
                const previous = items[index - 1];
                const newSupplier =
                  item.kind === 'outstanding-po-line' && (previous?.kind !== 'outstanding-po-line' || previous.supplier.code !== item.supplier.code);
                return (
                  <Fragment key={item.refId}>
                    {newSupplier && (
                      <Table.Tr>
                        <Table.Th scope="rowgroup" colSpan={columns.length} bg="var(--mantine-color-default-hover)">
                          {item.supplier.name}
                        </Table.Th>
                      </Table.Tr>
                    )}
                    <ItemRow item={item} onHandle={onHandle} />
                  </Fragment>
                );
              })
            : <SkeletonRows rows={4} columns={columns} />}
        </Table.Tbody>
      </Table>
    </WideTable>
  );
}

/** @param {{ item: ExceptionItem, onHandle: OnHandle }} props */
function ItemRow({ item, onHandle }) {
  /** @type {Array<Column<ExceptionItem>>} each queue's columns take its own items */
  const columns = COLUMNS[item.kind];
  return (
    <Table.Tr>
      {columns.map(({ label, amount, cell }) => (
        <Table.Td key={label} ta={amount ? 'right' : undefined} style={{ overflowWrap: 'anywhere' }}>
          {cell(item)}
        </Table.Td>
      ))}
      <Table.Td>
        <Stack gap="xs" align="flex-start">
          {item.kind === 'unapproved-substitution' && (
            <ApproveLinks soNumber={item.soNumber} soLine={item.soLine} parts={item.shippedParts} mt={0} />
          )}
          <Button variant="default" size="xs" aria-label={`Mark ${nameOf(item)} handled`} onClick={(event) => onHandle(item, event)}>
            Mark handled
          </Button>
        </Stack>
      </Table.Td>
    </Table.Tr>
  );
}
