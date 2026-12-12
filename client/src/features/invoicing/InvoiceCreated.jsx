import { Button, Group, Stack, Text } from '@mantine/core';
import { ChequeAmount } from '../../shared/components/ChequeAmount.jsx';
import { InvoiceNumber } from '../../shared/components/InvoiceNumber.jsx';
import { formatDate } from '../../shared/format.js';

/** @param {{ invoice: import('../../shared/queries.js').InvoiceView, onClose: () => void }} props */
export const InvoiceCreated = ({ invoice, onClose }) => (
  <Stack role="status">
    <ChequeAmount
      label={
        <>
          Invoice <InvoiceNumber invoiceNumber={invoice.invoiceNumber} /> is created
        </>
      }
      paise={invoice.totalPaise}
    >
      <Text size="sm" mt="sm">
        For {invoice.customer.name}, purchase order {invoice.customerPo}, dated {formatDate(invoice.invoiceDate)}.
      </Text>
    </ChequeAmount>
    <Group justify="flex-end">
      <Button onClick={onClose}>Done</Button>
    </Group>
  </Stack>
);
