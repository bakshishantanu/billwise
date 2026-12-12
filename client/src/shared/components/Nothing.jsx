import { Stack, Title } from '@mantine/core';

/**
 * An empty list: says so, and what would fill it.
 * @param {{ title: string, order?: 1 | 2, children?: import('react').ReactNode }} props `order` is 1 when it is the whole page
 */
export const Nothing = ({ title, order = 2, children }) => (
  <Stack align="center" gap="xs" py="3.5rem" px="md" ta="center">
    <Title order={order} size="h3">
      {title}
    </Title>
    {children}
  </Stack>
);
