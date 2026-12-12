import { Skeleton, Stack, VisuallyHidden } from '@mantine/core';
import { useParams } from 'react-router';
import { RecordPage } from '../../shared/components/RecordPage.jsx';
import { invoiceQuery } from '../../shared/queries.js';
import { Invoice } from './Invoice.jsx';

/** One invoice, as it was created. */
export function InvoicePage() {
  const { number } = useParams();
  return (
    <RecordPage query={invoiceQuery(number)} skeleton={<InvoiceSkeleton />} back={{ to: '/invoices', label: 'See all invoices' }}>
      {(invoice) => <Invoice invoice={invoice} />}
    </RecordPage>
  );
}

const InvoiceSkeleton = () => (
  <Stack gap="lg" maw="60rem">
    <VisuallyHidden role="status">Loading the invoice</VisuallyHidden>
    <Skeleton width="16rem" height="2rem" />
    <Skeleton height="2.75rem" />
    <Skeleton height="12rem" />
  </Stack>
);
