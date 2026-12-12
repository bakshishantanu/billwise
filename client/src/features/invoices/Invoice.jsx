import { Stack, Table, Title } from '@mantine/core';
import { amountInWords } from '../../shared/amountInWords.js';
import { Fact, Facts } from '../../shared/components/Facts.jsx';
import { Money } from '../../shared/components/Money.jsx';
import { OrderNumber } from '../../shared/components/OrderNumber.jsx';
import { WideTable } from '../../shared/components/WideTable.jsx';
import { formatCount, formatDate, formatMoney } from '../../shared/format.js';
import classes from './Invoice.module.css';

/** Laid out like the invoice a customer gets. @param {{ invoice: import('../../shared/queries.js').InvoiceView }} props */
export const Invoice = ({ invoice }) => (
  <Stack component="article" gap="lg" className={classes.invoice}>
    <Title order={1}>Invoice {invoice.invoiceNumber}</Title>
    <Facts>
      <Fact label="Invoiced to">{invoice.customer.name}</Fact>
      <Fact label="Date">{formatDate(invoice.invoiceDate)}</Fact>
      <Fact label="Customer PO">{invoice.customerPo}</Fact>
      <Fact label="Sales order">
        <OrderNumber soNumber={invoice.soNumber} />
      </Fact>
    </Facts>
    <div>
      <WideTable label="Lines" minWidth={600}>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Line</Table.Th>
              <Table.Th>Description</Table.Th>
              <Table.Th ta="right">Quantity</Table.Th>
              <Table.Th ta="right">Unit price</Table.Th>
              <Table.Th ta="right">Amount</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {invoice.lines.map((line) => (
              <InvoiceLine key={line.soLine} line={line} />
            ))}
          </Table.Tbody>
        </Table>
      </WideTable>
      <section aria-label="Total" className={classes.total}>
        <p className={classes.words}>{amountInWords(invoice.totalPaise)}</p>
        <p className={classes.amount}>{formatMoney(invoice.totalPaise)}</p>
      </section>
    </div>
  </Stack>
);

/** @param {{ line: import('../../shared/queries.js').InvoiceView['lines'][number] }} props */
const InvoiceLine = ({ line }) => (
  <Table.Tr>
    <Table.Td>{line.soLine}</Table.Td>
    <Table.Td>
      <strong>{line.part}</strong> {line.description}
      {line.note && <div className={classes.note}>{line.note}</div>}
    </Table.Td>
    <Table.Td ta="right">
      {formatCount(line.qty)} {line.unit}
    </Table.Td>
    <Table.Td ta="right">
      <Money paise={line.unitPricePaise} />
    </Table.Td>
    <Table.Td ta="right">
      <Money paise={line.amountPaise} />
    </Table.Td>
  </Table.Tr>
);
