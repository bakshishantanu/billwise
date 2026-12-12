import { Skeleton, Stack, VisuallyHidden } from '@mantine/core';
import { useParams } from 'react-router';
import { Notice } from '../../shared/components/Notice.jsx';
import { RecordPage } from '../../shared/components/RecordPage.jsx';
import { orderQuery } from '../../shared/queries.js';
import { OrderFacts } from './OrderFacts.jsx';
import { OrderHeader } from './OrderHeader.jsx';
import { OrderLines } from './OrderLines.jsx';
import { OrderMoney } from './OrderMoney.jsx';

/** One sales order: can it be billed, and if not, why? */
export function OrderPage() {
  const { so } = useParams();
  return (
    <RecordPage query={orderQuery(so)} skeleton={<OrderSkeleton />} back={{ to: '/', label: 'See all orders' }}>
      {(order) => <Order order={order} />}
    </RecordPage>
  );
}

/** @param {{ order: import('../../shared/queries.js').OrderView }} props */
const Order = ({ order }) => (
  <Stack gap="lg">
    <OrderHeader order={order} />
    {order.warnings.map(({ code, explanation }) => (
      <Notice key={code} kind="warning">
        {explanation}
      </Notice>
    ))}
    <OrderMoney order={order} />
    <OrderFacts order={order} />
    <OrderLines lines={order.lines} />
  </Stack>
);

const OrderSkeleton = () => (
  <Stack gap="lg">
    <VisuallyHidden role="status">Loading the order</VisuallyHidden>
    <Skeleton width="16rem" height="3.75rem" />
    <Skeleton height="12rem" radius="md" />
    <Skeleton height="4rem" />
    <Skeleton height="14rem" />
  </Stack>
);
