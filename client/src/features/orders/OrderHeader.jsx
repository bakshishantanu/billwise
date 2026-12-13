import { Group, Text, Title } from '@mantine/core';
import { CustomerName } from '../../shared/components/CustomerName.jsx';
import { StatusBadge } from '../../shared/components/StatusBadge.jsx';
import { canInvoice } from '../../shared/permissions.js';
import { useMe } from '../../shared/useSignedIn.js';
import { CreateInvoice } from '../invoicing/CreateInvoice.jsx';
import { nothingToInvoice } from './nothingToInvoice.js';

/** @param {{ order: import('../../shared/queries.js').OrderView }} props */
export function OrderHeader({ order }) {
  const { data: user } = useMe();
  return (
    <Group component="header" justify="space-between" align="flex-start">
      <div>
        <Group gap="md" align="baseline">
          <Title order={1}>{order.soNumber}</Title>
          <StatusBadge code={order.status.code} label={order.status.label} />
        </Group>
        <Text size="lg">
          <CustomerName customer={order.customer} fromOrder={order.soNumber} />
        </Text>
      </div>
      {canInvoice(user?.role) && <CreateInvoice soNumber={order.soNumber} blockedBy={nothingToInvoice(order)} />}
    </Group>
  );
}
