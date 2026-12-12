import { Text } from '@mantine/core';

/** A sales order's number, the handle people use for it. @param {{ soNumber: string }} props */
export const OrderNumber = ({ soNumber }) => (
  <Text span fw={600} size="sm" style={{ whiteSpace: 'nowrap' }}>
    {soNumber}
  </Text>
);
