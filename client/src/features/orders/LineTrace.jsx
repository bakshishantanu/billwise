import { Table } from '@mantine/core';
import { Chip } from '../../shared/components/Chip.jsx';
import { InvoiceNumber } from '../../shared/components/InvoiceNumber.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { formatCount, formatDate } from '../../shared/format.js';
import motion from '../../shared/motion.module.css';
import classes from './LineTrace.module.css';

/** @typedef {import('../../shared/queries.js').OrderView['lines'][number]} OrderLine */

/**
 * Where a line's figures come from, in the order it happened: what was ordered
 * from the supplier, every row the supplier sent about it, and the invoices.
 * @param {{ id: string, line: OrderLine }} props
 */
export const LineTrace = ({ id, line: { soLine, unit, trace } }) => (
  <section id={id} aria-label={`Where line ${soLine} comes from`} className={motion.opens}>
    <ol className={classes.steps}>
      {trace.poLines.length === 0 && (
        <Step title="Purchase order">
          <p>Not ordered from a supplier yet.</p>
        </Step>
      )}
      {trace.poLines.map((poLine) => (
        <PurchaseOrderSteps key={`${poLine.poNumber} ${poLine.poLine}`} poLine={poLine} />
      ))}
      <Step title="Invoices">
        {trace.invoiceLines.length === 0 ? (
          <p>Not invoiced yet.</p>
        ) : (
          <InvoiceRows invoiceLines={trace.invoiceLines} unit={unit} />
        )}
      </Step>
    </ol>
  </section>
);

/** @param {{ title: string, children: import('react').ReactNode }} props */
const Step = ({ title, children }) => (
  <li>
    <h3>{title}</h3>
    {children}
  </li>
);

/** @param {{ poLine: OrderLine['trace']['poLines'][number] }} props */
const PurchaseOrderSteps = ({ poLine }) => (
  <>
    <Step title="Purchase order">
      <p>
        <strong>
          {poLine.poNumber}, line {poLine.poLine}
        </strong>{' '}
        to {poLine.supplier.name}: {formatCount(poLine.qty)} {poLine.uom} of their part {poLine.supplierPart}
      </p>
    </Step>
    <Step title="Shipments">
      {poLine.shipmentLines.length === 0 ? (
        <p>{poLine.supplier.name} has not reported a shipment yet.</p>
      ) : (
        <ShipmentRows shipmentLines={poLine.shipmentLines} />
      )}
    </Step>
  </>
);

/** @param {{ shipmentLines: OrderLine['trace']['poLines'][number]['shipmentLines'] }} props */
const ShipmentRows = ({ shipmentLines }) => (
  <Table className={classes.rows}>
    <Table.Thead>
      <Table.Tr>
        <Table.Th>Shipped on</Table.Th>
        <Table.Th>Shipment</Table.Th>
        <Table.Th>Carrier and tracking</Table.Th>
        <Table.Th>Part shipped</Table.Th>
        <Table.Th ta="right">Quantity</Table.Th>
        <Table.Th>Supplier’s file</Table.Th>
        <Table.Th>In the figures</Table.Th>
      </Table.Tr>
    </Table.Thead>
    <Table.Tbody>
      {shipmentLines.map((shipment) => (
        <Table.Tr key={shipment.id} data-ignored={!shipment.counted || undefined}>
          <Table.Td>{formatDate(shipment.shipDate)}</Table.Td>
          <Table.Td>{shipment.shipmentId}</Table.Td>
          <Table.Td>
            {shipment.carrier} {shipment.tracking}
          </Table.Td>
          <Table.Td>{shipment.partShipped}</Table.Td>
          <Table.Td ta="right" className={classes.quantity}>
            {formatCount(shipment.qty)} {shipment.uom}
          </Table.Td>
          <Table.Td>
            {shipment.fileName}, row {shipment.rowNumber}
          </Table.Td>
          <Table.Td>{shipment.counted ? 'Counted' : <Ignored duplicateOf={shipment.duplicateOf} />}</Table.Td>
        </Table.Tr>
      ))}
    </Table.Tbody>
  </Table>
);

/** @param {{ duplicateOf: OrderLine['trace']['poLines'][number]['shipmentLines'][number]['duplicateOf'] }} props */
const Ignored = ({ duplicateOf }) =>
  duplicateOf ? (
    <>
      <Chip kind="quiet">Duplicate, ignored</Chip>
      <div className={classes.repeats}>
        Repeats row {duplicateOf.rowNumber} of {duplicateOf.fileName} ({duplicateOf.shipmentId})
      </div>
    </>
  ) : (
    <Chip kind="quiet">Not counted</Chip>
  );

/** @param {{ invoiceLines: OrderLine['trace']['invoiceLines'], unit: string }} props */
const InvoiceRows = ({ invoiceLines, unit }) => (
  <Table className={classes.rows}>
    <Table.Thead>
      <Table.Tr>
        <Table.Th>Date</Table.Th>
        <Table.Th>Invoice</Table.Th>
        <Table.Th ta="right">Quantity</Table.Th>
        <Table.Th ta="right">Amount</Table.Th>
        <Table.Th>Note</Table.Th>
      </Table.Tr>
    </Table.Thead>
    <Table.Tbody>
      {invoiceLines.map(({ invoiceNumber, invoiceDate, qty, amountPaise, note }) => (
        <Table.Tr key={invoiceNumber}>
          <Table.Td>{formatDate(invoiceDate)}</Table.Td>
          <Table.Td>
            <InvoiceNumber invoiceNumber={invoiceNumber} />
          </Table.Td>
          <Table.Td ta="right">
            {formatCount(qty)} {unit}
          </Table.Td>
          <Table.Td ta="right">
            <Money paise={amountPaise} />
          </Table.Td>
          <Table.Td>{note}</Table.Td>
        </Table.Tr>
      ))}
    </Table.Tbody>
  </Table>
);
