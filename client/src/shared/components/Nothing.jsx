import { Stack, Title } from '@mantine/core';

/**
 * An empty list: says so, and what would fill it.
 * @param {{ title: string, children?: import('react').ReactNode }} props
 */
export const Nothing = ({ title, children }) => (
  <Stack align="center" gap="xs" py="3.5rem" px="md" ta="center">
    <Title order={2} size="h3">
      {title}
    </Title>
    {children}
  </Stack>
);
