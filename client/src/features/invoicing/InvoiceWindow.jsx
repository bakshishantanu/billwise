import { Skeleton, Stack, VisuallyHidden } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { invoicePreviewQuery } from '../../shared/queries.js';
import { InvoiceForm } from './InvoiceForm.jsx';

/**
 * What is inside the window. It asks the server what can be invoiced each time
 * the window opens.
 * @param {{ soNumber: string, onClose: () => void }} props
 */
export function InvoiceWindow({ soNumber, onClose }) {
  const { data: preview, error, refetch } = useQuery(invoicePreviewQuery(soNumber));
  if (preview) {
    return <InvoiceForm preview={preview} onClose={onClose} />;
  }
  if (error?.code === 'NOTHING_BILLABLE') {
    return <Nothing title={error.message} />;
  }
  return error ? <LoadError error={error} onRetry={refetch} /> : <PreviewSkeleton />;
}

const PreviewSkeleton = () => (
  <Stack>
    <VisuallyHidden role="status">Working out what can be invoiced</VisuallyHidden>
    <Skeleton height="2.75rem" />
    <Skeleton height="10rem" />
    <Skeleton height="8.5rem" radius="md" />
  </Stack>
);
