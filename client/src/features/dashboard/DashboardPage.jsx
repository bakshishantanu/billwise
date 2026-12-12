import { Stack, VisuallyHidden } from '@mantine/core';
import { BillingToday } from './BillingToday.jsx';
import { OrderList } from './OrderList.jsx';

export function DashboardPage() {
  return (
    <Stack gap="lg">
      <VisuallyHidden component="h1">Dashboard</VisuallyHidden>
      <BillingToday />
      <OrderList />
    </Stack>
  );
}
