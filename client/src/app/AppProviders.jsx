import { MantineProvider } from '@mantine/core';
import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createQueryClient } from './queryClient.js';
import { theme } from './theme.js';

/**
 * Everything every screen needs: theme and server-state cache.
 * @param {{ children: import('react').ReactNode }} props
 */
export function AppProviders({ children }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <MantineProvider theme={theme}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </MantineProvider>
  );
}
