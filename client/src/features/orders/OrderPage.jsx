import { Anchor, Skeleton, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { LoadError } from '../../shared/components/LoadError.jsx';
import { Notice } from '../../shared/components/Notice.jsx';
import { Nothing } from '../../shared/components/Nothing.jsx';
import { orderQuery } from '../../shared/queries.js';
import { OrderFacts } from './OrderFacts.jsx';
import { OrderHeader } from './OrderHeader.jsx';
import { OrderLines } from './OrderLines.jsx';
import { OrderMoney } from './OrderMoney.jsx';

/** One sales order: can it be billed, and if not, why? */
export function OrderPage() {
  const { so } = useParams();
  const { data: order, error, refetch } = useQuery(orderQuery(so));
  if (order) {
    return <Order order={order} />;
  }
  if (error?.status === 404) {
    return (
      <Nothing title={error.message} order={1}>
        <Anchor component={Link} to="/">
          See all orders
        </Anchor>
      </Nothing>
    );
  }
  return error ? <LoadError error={error} onRetry={refetch} /> : <OrderSkeleton />;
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
    <Text className="mantine-visually-hidden" role="status">
      Loading the order
    </Text>
    <Skeleton width="16rem" height="3.75rem" />
    <Skeleton height="12rem" radius="md" />
    <Skeleton height="4rem" />
    <Skeleton height="14rem" />
  </Stack>
);
