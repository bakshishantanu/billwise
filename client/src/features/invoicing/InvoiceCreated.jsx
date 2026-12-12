import { Button, Group, Stack, Text } from '@mantine/core';
import { useEffect, useRef } from 'react';
import { ChequeAmount } from '../../shared/components/ChequeAmount.jsx';
import { InvoiceNumber } from '../../shared/components/InvoiceNumber.jsx';
import { formatDate } from '../../shared/format.js';
import classes from './InvoiceCreated.module.css';

/**
 * Takes the place of the form. The button that was pressed is gone, so this
 * takes the focus, and a screen reader says its name.
 * @param {{ invoice: import('../../shared/queries.js').InvoiceView, onClose: () => void }} props
 */
export function InvoiceCreated({ invoice, onClose }) {
  const created = useRef(/** @type {HTMLDivElement | null} */ (null));
  useEffect(() => created.current?.focus(), []);
  return (
    <Stack ref={created} tabIndex={-1} role="group" aria-label={`Invoice ${invoice.invoiceNumber} is created`} className={classes.created}>
      <ChequeAmount
        label={
          <>
            Invoice <InvoiceNumber invoiceNumber={invoice.invoiceNumber} /> is created
          </>
        }
        paise={invoice.totalPaise}
        justMade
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
}
