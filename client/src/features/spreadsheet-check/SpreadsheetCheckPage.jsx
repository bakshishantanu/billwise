import { Skeleton, Stack, Title, VisuallyHidden } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { spreadsheetCheckQuery } from '../../shared/queries.js';
import { BothTotals } from './BothTotals.jsx';
import { DifferingOrders } from './DifferingOrders.jsx';
import { Gap } from './Gap.jsx';

/** The old spreadsheet against Billwise on the day the sheet was taken: how far apart, and why. */
export function SpreadsheetCheckPage() {
  const { data: check, error, refetch } = useQuery(spreadsheetCheckQuery());
  return (
    <Stack gap="xl">
      <Title order={1}>Spreadsheet check</Title>
      {check ? (
        <>
          <BothTotals check={check} />
          <Gap check={check} />
          <DifferingOrders orders={check.orders} />
        </>
      ) : error ? (
        <LoadError error={error} onRetry={refetch} />
      ) : (
        <CheckSkeleton />
      )}
    </Stack>
  );
}

const CheckSkeleton = () => (
  <>
    <VisuallyHidden role="status">Comparing the spreadsheet with Billwise</VisuallyHidden>
    <Skeleton height="12.5rem" radius="md" />
    <Skeleton height="11rem" />
    <Skeleton height="16rem" />
  </>
);
