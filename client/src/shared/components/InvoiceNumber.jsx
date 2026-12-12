import { Anchor } from '@mantine/core';
import { Link } from 'react-router';
import { canInvoice } from '../permissions.js';
import { useMe } from '../useSignedIn.js';

/** An invoice's number; a link to the invoice for those who may read it. @param {{ invoiceNumber: string }} props */
export function InvoiceNumber({ invoiceNumber }) {
  const { data: user } = useMe();
  return canInvoice(user?.role) ? (
    <Anchor component={Link} to={`/invoices/${invoiceNumber}`} fw={600} inherit style={{ whiteSpace: 'nowrap' }}>
      {invoiceNumber}
    </Anchor>
  ) : (
    invoiceNumber
  );
}
