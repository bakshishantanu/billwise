import { Anchor } from '@mantine/core';
import { canInvoice } from '../permissions.js';
import { useMe } from '../useSignedIn.js';
import { OnwardLink } from './PageLink.jsx';

/** An invoice's number; a link to the invoice for those who may read it. @param {{ invoiceNumber: string }} props */
export function InvoiceNumber({ invoiceNumber }) {
  const { data: user } = useMe();
  return canInvoice(user?.role) ? (
    <Anchor component={OnwardLink} to={`/invoices/${invoiceNumber}`} fw={600} inherit style={{ whiteSpace: 'nowrap' }}>
      {invoiceNumber}
    </Anchor>
  ) : (
    invoiceNumber
  );
}
