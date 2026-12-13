import { Anchor } from '@mantine/core';
import { OnwardLink } from './PageLink.jsx';

/** A sales order's number, the handle people use for it; opens the order. @param {{ soNumber: string }} props */
export const OrderNumber = ({ soNumber }) => (
  <Anchor component={OnwardLink} to={`/orders/${soNumber}`} fw={600} size="sm" style={{ whiteSpace: 'nowrap' }}>
    {soNumber}
  </Anchor>
);
